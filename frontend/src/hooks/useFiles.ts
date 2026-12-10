import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { fileApi } from "@/api/file.api";

const FILES_STALE_TIME = 1000 * 60 * 30;
const FILES_GC_TIME = 1000 * 60 * 45;

export const fileKeys = {
  all: ["files"] as const,
  byDirectory: (dirId?: string) => ["files", dirId] as const,
  bin: () => ["bin"] as const,
  preview: (fileId: string | null) => ["file-preview", fileId] as const,
};

export function useDirectoryFiles(dirId?: string, limit = 20, enabled = true) {
  return useInfiniteQuery({
    queryKey: fileKeys.byDirectory(dirId),
    staleTime: FILES_STALE_TIME,
    gcTime: FILES_GC_TIME,
    initialPageParam: null as string | null,
    queryFn:
      dirId && enabled
        ? async ({ pageParam, signal }) => {
            const res = await fileApi.getDirectoryFiles(
              dirId,
              { cursor: pageParam, limit },
              signal,
            );
            return res.data;
          }
        : skipToken,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.nextCursor : null,
  });
}

export function useFilePreview(fileId: string | null) {
  return useQuery({
    queryKey: fileKeys.preview(fileId),
    meta: { silentError: true },
    queryFn: fileId
      ? async ({ signal }) => {
          const res = await fileApi.getPreviewUrl(fileId, signal);
          return res.data;
        }
      : skipToken,
  });
}

export function useFileMutations(currentDirId?: string) {
  const queryClient = useQueryClient();

  const renameFileMutation = useMutation({
    meta: { silentError: true },
    mutationFn: async ({
      fileId,
      newFilename,
    }: {
      fileId: string;
      newFilename: string;
    }) => {
      const res = await fileApi.renameFile(fileId, newFilename);
      return res.data;
    },
    onSuccess: async (_data, variables) => {
      queryClient.removeQueries({
        queryKey: fileKeys.preview(variables.fileId),
      });
      queryClient.removeQueries({ queryKey: ["search"] });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["directory"] }),
        queryClient.invalidateQueries({
          queryKey: currentDirId
            ? fileKeys.byDirectory(currentDirId)
            : fileKeys.all,
        }),
        queryClient.invalidateQueries({ queryKey: ["shared-with-me"] }),
      ]);
    },
  });

  const moveFileMutation = useMutation({
    meta: { silentError: true },
    mutationFn: async ({
      fileId,
      targetDirId,
    }: {
      fileId: string;
      targetDirId: string;
    }) => {
      const res = await fileApi.moveFile(fileId, targetDirId);
      return res.data;
    },
    onSuccess: async (_data, variables) => {
      queryClient.removeQueries({ queryKey: ["search"] });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["directory"] }),
        queryClient.invalidateQueries({ queryKey: ["directories"] }),
        queryClient.invalidateQueries({
          queryKey: currentDirId
            ? fileKeys.byDirectory(currentDirId)
            : fileKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: fileKeys.byDirectory(variables.targetDirId),
        }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });

  const softDeleteFileMutation = useMutation({
    mutationFn: async (fileId: string) => {
      await fileApi.softDeleteFile(fileId);
    },
    onSuccess: async (_data, deletedFileId) => {
      queryClient.removeQueries({
        queryKey: fileKeys.preview(deletedFileId),
      });
      queryClient.removeQueries({ queryKey: ["search"] });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["directory"] }),
        queryClient.invalidateQueries({ queryKey: ["directories"] }),
        queryClient.invalidateQueries({
          queryKey: currentDirId
            ? fileKeys.byDirectory(currentDirId)
            : fileKeys.all,
        }),
        queryClient.invalidateQueries({ queryKey: fileKeys.bin() }),
        queryClient.invalidateQueries({ queryKey: ["shared-with-me"] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });

  const downloadFileMutation = useMutation({
    mutationFn: async (fileId: string) => {
      const res = await fileApi.getDownloadUrl(fileId);
      return res.data;
    },
    onSuccess: (data) => {
      window.location.assign(data.url);
    },
  });

  return {
    renameFileMutation,
    moveFileMutation,
    softDeleteFileMutation,
    downloadFileMutation,
  };
}