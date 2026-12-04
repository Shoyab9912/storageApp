import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { fileApi } from "@/api/file.api";

export const fileKeys = {
  byDirectory: (dirId?: string) => ["files", dirId] as const,
  bin: () => ["bin"] as const,
  preview: (fileId: string) => ["file-preview", fileId] as const,
};

export function useDirectoryFiles(dirId?: string, limit = 20) {
  return useInfiniteQuery({
    queryKey: fileKeys.byDirectory(dirId),
    enabled: Boolean(dirId),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      const res = await fileApi.getDirectoryFiles(
        dirId!,
        { cursor: pageParam, limit },
        signal,
      );
      return res.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore
        ? (lastPage.pagination.nextCursor ?? undefined)
        : undefined,
  });
}

export function useFilePreview(fileId: string | null) {
  return useQuery({
    queryKey: fileKeys.preview(fileId ?? ""),
    enabled: Boolean(fileId),
    meta: { silentError: true },
    queryFn: async ({ signal }) => {
      const res = await fileApi.getPreviewUrl(fileId!, signal);
      return res.data;
    },
  });
}

export function useFileMutations(currentDirId?: string) {
  const queryClient = useQueryClient();

  // Modal form mutation — errors rendered inline via mutation.error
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
    onSuccess: () => {
      if (currentDirId) {
        void queryClient.invalidateQueries({
          queryKey: fileKeys.byDirectory(currentDirId),
        });
      }
    },
  });

  // Modal form mutation — errors rendered inline via mutation.error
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
    onSuccess: (_data, variables) => {
      if (currentDirId) {
        void queryClient.invalidateQueries({
          queryKey: fileKeys.byDirectory(currentDirId),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: fileKeys.byDirectory(variables.targetDirId),
      });
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });

  // Action mutation — errors handled globally by queryClient.ts
  const softDeleteFileMutation = useMutation({
    mutationFn: async (fileId: string) => {
      await fileApi.softDeleteFile(fileId);
    },
    onSuccess: () => {
      if (currentDirId) {
        void queryClient.invalidateQueries({
          queryKey: fileKeys.byDirectory(currentDirId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: fileKeys.bin() });
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });

  // Action mutation — S3 sets Content-Disposition: attachment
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