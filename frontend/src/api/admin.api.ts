import { api } from "@/api/client.api";
import type { ApiResponse, UserRole } from "@/types/api";

export type AdminUserStatus = "all" | "active" | "deleted";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  picture?: string | null;
  role: UserRole;
  isDeleted: boolean;
  deletedAt: string | null;
  canRestore: boolean;
  isLoggedIn: boolean;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface AdminFileItem {
  _id: string;
  name: string;
  extension: string;
  size: number;
  parentDirId: string;
  createdAt: string;
}

export interface AdminDirectoryItem {
  _id: string;
  name: string;
  parentDirId: string | null;
  size: number;
  createdAt: string;
}

export interface AdminUserFilesResponse {
  files: AdminFileItem[];
  page: number;
  limit: number;
}

export interface AdminUserDirectoriesResponse {
  directories: AdminDirectoryItem[];
  page: number;
  limit: number;
}

export const adminApi = {
  getUsers: (
    page = 1,
    limit = 20,
    q = "",
    status: AdminUserStatus = "all",
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<AdminUsersResponse>>("/admin/users", {
      params: {
        page,
        limit,
        ...(q ? { q } : {}),
        ...(status !== "all" ? { status } : {}),
      },
      signal,
    }),

  getUserFiles: (
    userId: string,
    page = 1,
    limit = 20,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<AdminUserFilesResponse>>(
      `/admin/users/${userId}/files`,
      { params: { page, limit }, signal },
    ),

  getUserDirectories: (
    userId: string,
    page = 1,
    limit = 20,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<AdminUserDirectoriesResponse>>(
      `/admin/users/${userId}/directories`,
      { params: { page, limit }, signal },
    ),

  logoutUser: (userId: string) =>
    api.post<unknown, null>(`/admin/users/${userId}/logout`),

  restoreUser: (userId: string) =>
    api.patch<unknown, ApiResponse<null>>(`/admin/users/${userId}/restore`),

  changeUserRole: (userId: string, role: "Admin" | "User") =>
    api.patch<unknown, ApiResponse<null>>(`/admin/users/${userId}/role`, {
      role,
    }),
};