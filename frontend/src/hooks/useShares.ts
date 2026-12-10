import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import {
  isPublicShareFile,
  shareApi,
  type SharePermission,
  type ShareResourceType,
} from "@/api/share.api";

const PAGE_LIMIT = 20;

export function useSharedWithMe() {
  return useInfiniteQuery({
    queryKey: ["shared-with-me"],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      const res = await shareApi.getSharedWithMe(
        { cursor: pageParam, limit: PAGE_LIMIT },
        signal,
      );
      return res.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.nextCursor : null,
  });
}

export function useSharedUsers(
  resourceType: ShareResourceType | null,
  resourceId: string | null,
) {
  return useQuery({
    queryKey: ["shares", "users", resourceType, resourceId],
    queryFn:
      resourceType && resourceId
        ? async ({ signal }) => {
            const res = await shareApi.getSharedUsers(
              resourceType,
              resourceId,
              signal,
            );
            return res.data;
          }
        : skipToken,
  });
}

export function useShareLink(
  resourceType: ShareResourceType | null,
  resourceId: string | null,
) {
  return useQuery({
    queryKey: ["shares", "link", resourceType, resourceId],
    retry: false,
    meta: { silentError: true },
    queryFn:
      resourceType && resourceId
        ? async ({ signal }) => {
            try {
              const res = await shareApi.getShareLink(
                resourceType,
                resourceId,
                signal,
              );
              return res.data;
            } catch (error) {
              if (axios.isAxiosError(error) && error.response?.status === 404) {
                return null;
              }
              throw error;
            }
          }
        : skipToken,
  });
}

export function useShareMutations(
  resourceType: ShareResourceType | null,
  resourceId: string | null,
) {
  const queryClient = useQueryClient();

  const invalidateUsers = () =>
    queryClient.invalidateQueries({
      queryKey: ["shares", "users", resourceType, resourceId],
    });

  const invalidateLink = () =>
    queryClient.invalidateQueries({
      queryKey: ["shares", "link", resourceType, resourceId],
    });

  const inviteUserMutation = useMutation({
    mutationFn: (payload: { email: string; permission: SharePermission }) => {
      if (!resourceType || !resourceId) {
        return Promise.reject(new Error("Missing share target"));
      }
      return shareApi.shareViaEmail(resourceType, resourceId, payload);
    },
    onSuccess: async () => {
      toast.success("Access granted");
      await invalidateUsers();
    },
    meta: { silentError: true },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: ({
      userId,
      permission,
    }: {
      userId: string;
      permission: SharePermission;
    }) => {
      if (!resourceType || !resourceId) {
        return Promise.reject(new Error("Missing share target"));
      }
      return shareApi.updatePermission(
        resourceType,
        resourceId,
        userId,
        permission,
      );
    },
    onSuccess: async () => {
      toast.success("Permission updated");
      await invalidateUsers();
    },
  });

  const revokeUserMutation = useMutation({
    mutationFn: (userId: string) => {
      if (!resourceType || !resourceId) {
        return Promise.reject(new Error("Missing share target"));
      }
      return shareApi.revokeUserAccess(resourceType, resourceId, userId);
    },
    onSuccess: async () => {
      toast.success("Access revoked");
      await invalidateUsers();
    },
  });

  const createLinkMutation = useMutation({
    mutationFn: (expiresIn: number) => {
      if (!resourceType || !resourceId) {
        return Promise.reject(new Error("Missing share target"));
      }
      return shareApi.createShareLink(resourceType, resourceId, expiresIn);
    },
    onSuccess: async (res) => {
      queryClient.setQueryData(
        ["shares", "link", resourceType, resourceId],
        res.data,
      );
      toast.success("Public link created");
      await invalidateLink();
    },
  });

  const revokeLinkMutation = useMutation({
    mutationFn: () => {
      if (!resourceType || !resourceId) {
        return Promise.reject(new Error("Missing share target"));
      }
      return shareApi.revokeShareLink(resourceType, resourceId);
    },
    onSuccess: async () => {
      queryClient.setQueryData(
        ["shares", "link", resourceType, resourceId],
        null,
      );
      toast.success("Public link revoked");
      await invalidateLink();
    },
  });

  return {
    inviteUserMutation,
    updatePermissionMutation,
    revokeUserMutation,
    createLinkMutation,
    revokeLinkMutation,
  };
}

export function usePublicShare(token: string | undefined) {
  return useInfiniteQuery({
    queryKey: ["public-share", token],
    initialPageParam: null as string | null,
    retry: false,
    meta: { silentError: true },
    queryFn: token
      ? async ({ pageParam, signal }) => {
          const res = await shareApi.getPublicShare(
            token,
            { cursor: pageParam, limit: PAGE_LIMIT },
            signal,
          );
          return res.data;
        }
      : skipToken,
    getNextPageParam: (lastPage) => {
      if (isPublicShareFile(lastPage)) return null;
      return lastPage.pagination.hasMore ? lastPage.pagination.nextCursor : null;
    },
  });
}

export function usePublicDirectory(
  token: string | undefined,
  dirId: string | undefined,
) {
  return useInfiniteQuery({
    queryKey: ["public-share", token, "directory", dirId],
    initialPageParam: null as string | null,
    retry: false,
    meta: { silentError: true },
    queryFn:
      token && dirId
        ? async ({ pageParam, signal }) => {
            const res = await shareApi.getPublicDirectory(
              token,
              dirId,
              { cursor: pageParam, limit: PAGE_LIMIT },
              signal,
            );
            return res.data;
          }
        : skipToken,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.nextCursor : null,
  });
}

export function usePublicShareDownloads(token: string | undefined) {
  const downloadRootFileMutation = useMutation({
    mutationFn: () => {
      if (!token) return Promise.reject(new Error("Missing share token"));
      return shareApi.getPublicShare(token, { action: "download" });
    },
    onSuccess: (res) => {
      if (isPublicShareFile(res.data)) {
        window.location.assign(res.data.url);
      }
    },
  });

  const downloadNestedFileMutation = useMutation({
    mutationFn: (fileId: string) => {
      if (!token) return Promise.reject(new Error("Missing share token"));
      return shareApi.getPublicNestedFile(token, fileId, "download");
    },
    onSuccess: (res) => {
      window.location.assign(res.data.url);
    },
  });

  return {
    downloadRootFileMutation,
    downloadNestedFileMutation,
  };
}

export function usePublicNestedFile(
  token: string | undefined,
  fileId: string | null,
) {
  return useQuery({
    queryKey: ["public-share", token, "file", fileId],
    retry: false,
    meta: { silentError: true },
    staleTime: 1000 * 60 * 5,
    queryFn:
      token && fileId
        ? async ({ signal }) => {
            const res = await shareApi.getPublicNestedFile(
              token,
              fileId,
              undefined,
              signal,
            );
            return res.data;
          }
        : skipToken,
  });
}