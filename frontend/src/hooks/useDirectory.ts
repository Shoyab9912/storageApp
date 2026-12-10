import {
  type InfiniteData,
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { directoryApi } from "@/api/directory.api";
import { fileKeys } from "@/hooks/useFiles";
import type {
  CreateDirectoryPayload,
  DirectoryFilesResponse,
  DirectoryListResponse,
  RenameDirectoryPayload,
} from "@/types/api";

const DIRECTORY_STALE_TIME = 1000 * 60 * 30;
const DIRECTORY_GC_TIME = 1000 * 60 * 45;

export const directoryKeys = {
  all: ["directory"] as const,
  view: (dirId?: string) => ["directory", dirId] as const,
  allChildren: ["directories"] as const,
  children: (dirId?: string) => ["directories", dirId] as const,
};

export function useDirectoryView(dirId?: string, limit = 20) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: directoryKeys.view(dirId),
    staleTime: DIRECTORY_STALE_TIME,
    gcTime: DIRECTORY_GC_TIME,
    queryFn: dirId
      ? async ({ signal }) => {
          const res = await directoryApi.getDirectory(dirId, { limit }, signal);
          const data = res.data;
          const resolvedId = data.directory._id;

          queryClient.setQueryData<
            InfiniteData<DirectoryListResponse, string | null>
          >(directoryKeys.children(resolvedId), {
            pages: [data.childDirectories],
            pageParams: [null],
          });

          queryClient.setQueryData<
            InfiniteData<DirectoryFilesResponse, string | null>
          >(fileKeys.byDirectory(resolvedId), {
            pages: [data.directoryFiles],
            pageParams: [null],
          });

          return data;
        }
      : skipToken,
  });
}

export function useChildDirectories(
  dirId?: string,
  limit = 20,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: directoryKeys.children(dirId),
    staleTime: DIRECTORY_STALE_TIME,
    gcTime: DIRECTORY_GC_TIME,
    initialPageParam: null as string | null,
    queryFn:
      dirId && enabled
        ? async ({ pageParam, signal }) => {
            const res = await directoryApi.getChildDirectories(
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
    onSuccess: async (_data, variables) => {
      queryClient.removeQueries({ queryKey: ["search"] });

      const targetKeyId = variables.parentDirId ?? currentDirId;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: directoryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: targetKeyId
            ? directoryKeys.children(targetKeyId)
            : directoryKeys.allChildren,
        }),
      ]);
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
    onSuccess: async (_data, variables) => {
      queryClient.removeQueries({ queryKey: ["search"] });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: directoryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: directoryKeys.view(variables.dirId),
        }),
        queryClient.invalidateQueries({
          queryKey: currentDirId
            ? directoryKeys.children(currentDirId)
            : directoryKeys.allChildren,
        }),
        queryClient.invalidateQueries({ queryKey: ["shared-with-me"] }),
      ]);
    },
  });

  const deleteDirectoryMutation = useMutation({
    mutationFn: async (dirId: string) => {
      await directoryApi.deleteDirectory(dirId);
    },
    onSuccess: async (_data, deletedDirId) => {
      queryClient.removeQueries({
        queryKey: directoryKeys.view(deletedDirId),
      });
      queryClient.removeQueries({
        queryKey: directoryKeys.children(deletedDirId),
      });
      queryClient.removeQueries({
        queryKey: fileKeys.byDirectory(deletedDirId),
      });
      queryClient.removeQueries({ queryKey: ["search"] });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: directoryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: currentDirId
            ? directoryKeys.children(currentDirId)
            : directoryKeys.allChildren,
        }),
        queryClient.invalidateQueries({ queryKey: ["shared-with-me"] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
    },
  });

  return {
    createDirectoryMutation,
    renameDirectoryMutation,
    deleteDirectoryMutation,
  };
}