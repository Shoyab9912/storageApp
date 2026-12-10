import axios from "axios";
import { create, type StoreApi } from "zustand";
import { fileApi } from "@/api/file.api";
import {
  getApiErrorMessage,
  handleGlobalApiError,
  queryClient,
} from "@/lib/queryClient";

export type UploadStatus =
  | "queued"
  | "initiating"
  | "uploading"
  | "completing"
  | "completed"
  | "error"
  | "cancelled";

export interface UploadItem {
  id: string;
  file: File;
  name: string;
  size: number;
  parentDirId?: string;
  fileId?: string;
  progress: number;
  status: UploadStatus;
  error?: string;
}

interface UploadState {
  items: UploadItem[];
  isMinimized: boolean;
  isDrawerOpen: boolean;
  enqueueFiles: (files: File[], parentDirId?: string) => void;
  cancelUpload: (id: string) => Promise<void>;
  retryUpload: (id: string) => void;
  removeItem: (id: string) => void;
  clearFinished: () => void;
  toggleMinimized: () => void;
  closeDrawer: () => void;
}

const MAX_CONCURRENT_UPLOADS = 3;
const abortControllers = new Map<string, AbortController>();
let activeCount = 0;

function updateItem(
  set: StoreApi<UploadState>["setState"],
  id: string,
  patch: Partial<UploadItem>,
) {
  set((state) => ({
    items: state.items.map((item) =>
      item.id === id ? { ...item, ...patch } : item,
    ),
  }));
}

async function invalidateAfterUpload(parentDirId?: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["me"] }),
    parentDirId
      ? queryClient.invalidateQueries({ queryKey: ["files", parentDirId] })
      : queryClient.invalidateQueries({ queryKey: ["files"] }),
    queryClient.invalidateQueries({
      queryKey: ["directory"],
      refetchType: "none",
    }),
    queryClient.invalidateQueries({
      queryKey: ["directories"],
      refetchType: "none",
    }),
  ]);
}

export const useUploadStore = create<UploadState>((set, get) => {
  const processQueue = () => {
    while (activeCount < MAX_CONCURRENT_UPLOADS) {
      const next = get().items.find((item) => item.status === "queued");
      if (!next) return;

      activeCount += 1;
      void runUpload(next.id);
    }
  };

  const runUpload = async (id: string) => {
    const current = get().items.find((item) => item.id === id);
    if (!current || current.status === "cancelled") {
      activeCount = Math.max(0, activeCount - 1);
      processQueue();
      return;
    }

    const controller = new AbortController();
    abortControllers.set(id, controller);
    let serverFileId: string | undefined;

    try {
      updateItem(set, id, {
        status: "initiating",
        progress: 0,
        error: undefined,
      });

      const initRes = await fileApi.initiateUpload({
        name: current.name,
        size: current.size,
        contentType: current.file.type || "application/octet-stream",
        parentDirId: current.parentDirId,
      });

      const { uploadSignedUrl, fileId } = initRes.data;
      serverFileId = fileId;

      const latestAfterInit = get().items.find((item) => item.id === id);
      if (!latestAfterInit || latestAfterInit.status === "cancelled") {
        await fileApi.cancelUpload(fileId).catch(() => undefined);
        await queryClient.invalidateQueries({ queryKey: ["me"] });
        return;
      }

      updateItem(set, id, { fileId, status: "uploading", progress: 0 });

      await fileApi.uploadToS3(
        uploadSignedUrl,
        current.file,
        (percent: number) => {
          updateItem(set, id, { progress: percent });
        },
        controller.signal,
      );

      updateItem(set, id, { status: "completing", progress: 100 });
      await fileApi.completeUpload({ fileId });

      updateItem(set, id, { status: "completed", progress: 100 });
      await invalidateAfterUpload(current.parentDirId);
    } catch (error) {
      const latest = get().items.find((item) => item.id === id);
      const wasCancelled =
        latest?.status === "cancelled" || axios.isCancel(error);

      if (wasCancelled) {
        updateItem(set, id, { status: "cancelled" });
      } else {
        if (serverFileId) {
          await fileApi.cancelUpload(serverFileId).catch(() => undefined);
          await queryClient.invalidateQueries({ queryKey: ["me"] });
        }

        handleGlobalApiError(error);
        updateItem(set, id, {
          status: "error",
          error: getApiErrorMessage(error, "Upload failed"),
        });
      }
    } finally {
      abortControllers.delete(id);
      activeCount = Math.max(0, activeCount - 1);
      processQueue();
    }
  };

  return {
    items: [],
    isMinimized: false,
    isDrawerOpen: false,

    enqueueFiles: (files, parentDirId) => {
      if (files.length === 0) return;

      const newItems: UploadItem[] = files.map((file) => ({
        id: crypto.randomUUID(),
        file,
        name: file.name,
        size: file.size,
        parentDirId,
        progress: 0,
        status: "queued",
      }));

      set((state) => ({
        items: [...newItems, ...state.items],
        isDrawerOpen: true,
        isMinimized: false,
      }));

      processQueue();
    },

    cancelUpload: async (id) => {
      const target = get().items.find((item) => item.id === id);
      if (!target) return;

      updateItem(set, id, { status: "cancelled" });

      const controller = abortControllers.get(id);
      if (controller) {
        controller.abort();
      }

      if (target.fileId && target.status !== "completed") {
        await fileApi.cancelUpload(target.fileId).catch(() => undefined);
        await queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    },

    retryUpload: (id) => {
      const target = get().items.find((item) => item.id === id);
      if (!target) return;

      updateItem(set, id, {
        status: "queued",
        progress: 0,
        error: undefined,
        fileId: undefined,
      });

      processQueue();
    },

    removeItem: (id) => {
      set((state) => {
        const nextItems = state.items.filter((item) => item.id !== id);
        return {
          items: nextItems,
          isDrawerOpen: nextItems.length > 0 ? state.isDrawerOpen : false,
        };
      });
    },

    clearFinished: () => {
      set((state) => {
        const remaining = state.items.filter(
          (item) =>
            item.status === "queued" ||
            item.status === "initiating" ||
            item.status === "uploading" ||
            item.status === "completing",
        );
        return {
          items: remaining,
          isDrawerOpen: remaining.length > 0,
        };
      });
    },

    toggleMinimized: () => {
      set((state) => ({ isMinimized: !state.isMinimized }));
    },

    closeDrawer: () => {
      const hasActive = get().items.some(
        (item) =>
          item.status === "queued" ||
          item.status === "initiating" ||
          item.status === "uploading" ||
          item.status === "completing",
      );

      if (hasActive) {
        set({ isMinimized: true });
      } else {
        set({ items: [], isDrawerOpen: false, isMinimized: false });
      }
    },
  };
});