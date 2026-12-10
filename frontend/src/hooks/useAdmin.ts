import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, type AdminUserStatus } from "@/api/admin.api";
import { getApiErrorMessage } from "@/lib/queryClient";

export const adminKeys = {
  all: () => ["admin"] as const,
  users: (page: number, limit: number, q: string, status: AdminUserStatus) =>
    ["admin", "users", page, limit, q, status] as const,
  userFiles: (userId: string, page: number, limit: number) =>
    ["admin", "users", userId, "files", page, limit] as const,
  userDirectories: (userId: string, page: number, limit: number) =>
    ["admin", "users", userId, "directories", page, limit] as const,
};

export function useAdminUsers(
  page: number,
  limit = 20,
  q = "",
  status: AdminUserStatus = "all",
) {
  return useQuery({
    queryKey: adminKeys.users(page, limit, q, status),
    queryFn: async ({ signal }) => {
      const res = await adminApi.getUsers(page, limit, q, status, signal);
      return res.data;
    },
    placeholderData: keepPreviousData,
  });
}

export function useAdminUserFiles(
  userId: string | null,
  page: number,
  enabled: boolean,
  limit = 20,
) {
  return useQuery({
    queryKey: adminKeys.userFiles(userId ?? "", page, limit),
    queryFn: async ({ signal }) => {
      if (!userId) throw new Error("Missing userId");
      const res = await adminApi.getUserFiles(userId, page, limit, signal);
      return res.data;
    },
    enabled: Boolean(userId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAdminUserDirectories(
  userId: string | null,
  page: number,
  enabled: boolean,
  limit = 20,
) {
  return useQuery({
    queryKey: adminKeys.userDirectories(userId ?? "", page, limit),
    queryFn: async ({ signal }) => {
      if (!userId) throw new Error("Missing userId");
      const res = await adminApi.getUserDirectories(
        userId,
        page,
        limit,
        signal,
      );
      return res.data;
    },
    enabled: Boolean(userId) && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAdminMutations() {
  const queryClient = useQueryClient();

  const invalidateUsers = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  };

  const logoutUserMutation = useMutation({
    meta: { silentError: true },
    mutationFn: (userId: string) => adminApi.logoutUser(userId),
    onSuccess: () => {
      toast.success("User signed out from all devices");
      invalidateUsers();
    },
    onError: (err: unknown) => {
      toast.error(getApiErrorMessage(err, "Failed to log out user"));
    },
  });

  const restoreUserMutation = useMutation({
    meta: { silentError: true },
    mutationFn: (userId: string) => adminApi.restoreUser(userId),
    onSuccess: () => {
      toast.success("User account restored");
      invalidateUsers();
    },
    onError: (err: unknown) => {
      toast.error(getApiErrorMessage(err, "Failed to restore user"));
    },
  });

  const changeRoleMutation = useMutation({
    meta: { silentError: true },
    mutationFn: ({
      userId,
      role,
    }: {
      userId: string;
      role: "Admin" | "User";
    }) => adminApi.changeUserRole(userId, role),
    onSuccess: () => {
      toast.success("User role updated and sessions cleared");
      invalidateUsers();
    },
    onError: (err: unknown) => {
      toast.error(getApiErrorMessage(err, "Failed to update role"));
    },
  });

  return {
    logoutUserMutation,
    restoreUserMutation,
    changeRoleMutation,
  };
}