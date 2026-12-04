import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { directoryApi } from "@/api/directory.api";
import type {
  CreateDirectoryPayload,
  RenameDirectoryPayload,
} from "@/types/api";

export const directoryKeys = {
  detail: (dirId?: string) => ["directory", dirId ?? "root"] as const,
  children: (dirId?: string) => ["directories", dirId] as const,
  breadcrumb: (dirId?: string) => ["breadcrumb", dirId] as const,
};

export function useDirectory(dirId?: string) {
  return useQuery({
    queryKey: directoryKeys.detail(dirId),
    queryFn: async ({ signal }) => {
      const res = await directoryApi.getDirectory(dirId, signal);
      return res.data;
    },
  });
}

export function useChildDirectories(dirId?: string, limit = 20) {
  return useInfiniteQuery({
    queryKey: directoryKeys.children(dirId),
    enabled: Boolean(dirId),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      const res = await directoryApi.getChildDirectories(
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

export function useBreadcrumb(dirId?: string) {
  return useQuery({
    queryKey: directoryKeys.breadcrumb(dirId),
    enabled: Boolean(dirId),
    queryFn: async ({ signal }) => {
      const res = await directoryApi.getBreadcrumb(dirId!, signal);
      return res.data;
    },
  });
}

export function useDirectoryMutations(currentDirId?: string) {
  const queryClient = useQueryClient();

  const createDirectoryMutation = useMutation({
    meta: { silentError: true },
    mutationFn: async ({
      name,
      parentDirId,
    }: CreateDirectoryPayload & { parentDirId?: string }) => {
      const res = await directoryApi.createDirectory({ name }, parentDirId);
      return res.data;
    },
    onSuccess: (_data, variables) => {
      const targetKeyId = variables.parentDirId ?? currentDirId;
      if (targetKeyId) {
        void queryClient.invalidateQueries({
          queryKey: directoryKeys.children(targetKeyId),
        });
      }
    },
  });

  const renameDirectoryMutation = useMutation({
    meta: { silentError: true },
    mutationFn: async ({
      dirId,
      newDirName,
    }: RenameDirectoryPayload & { dirId: string }) => {
      const res = await directoryApi.renameDirectory(dirId, { newDirName });
      return res.data;
    },
    onSuccess: (_data, variables) => {
      if (currentDirId) {
        void queryClient.invalidateQueries({
          queryKey: directoryKeys.children(currentDirId),
        });
        void queryClient.invalidateQueries({
          queryKey: directoryKeys.breadcrumb(currentDirId),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: directoryKeys.detail(variables.dirId),
      });
    },
  });

  const deleteDirectoryMutation = useMutation({
    mutationFn: async (dirId: string) => {
      await directoryApi.deleteDirectory(dirId);
    },
    onSuccess: () => {
      if (currentDirId) {
        void queryClient.invalidateQueries({
          queryKey: directoryKeys.children(currentDirId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });

  return {
    createDirectoryMutation,
    renameDirectoryMutation,
    deleteDirectoryMutation,
  };
}