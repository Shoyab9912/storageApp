import { api } from "@/api/client.api";
import type {
  ApiResponse,
  BreadcrumbItem,
  CreateDirectoryPayload,
  CursorParams,
  DirectoryFilesResponse,
  DirectoryItem,
  DirectoryListResponse,
  RenameDirectoryPayload,
} from "@/types/api";

export const directoryApi = {
 
  getDirectory: (dirId?: string, signal?: AbortSignal) => {
    const endpoint = dirId ? `/directories/${dirId}` : "/directories";
    return api.get<unknown, ApiResponse<DirectoryItem>>(endpoint, { signal });
  },

  getChildDirectories: (
    dirId: string,
    params?: CursorParams,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<DirectoryListResponse>>(
      `/directories/${dirId}/directories`,
      { params, signal },
    ),

  getDirectoryFiles: (
    dirId: string,
    params?: CursorParams,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<DirectoryFilesResponse>>(
      `/directories/${dirId}/files`,
      { params, signal },
    ),

  
  getBreadcrumb: (dirId: string, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<BreadcrumbItem[]>>(
      `/directories/${dirId}/breadCrumb`,
      { signal },
    ),

  createDirectory: (payload: CreateDirectoryPayload, parentDirId?: string) => {
    const endpoint = parentDirId
      ? `/directories/${parentDirId}`
      : "/directories";
    return api.post<unknown, ApiResponse<DirectoryItem>>(endpoint, payload);
  },

  renameDirectory: (dirId: string, payload: RenameDirectoryPayload) =>
    api.patch<unknown, ApiResponse<DirectoryItem>>(
      `/directories/${dirId}`,
      payload,
    ),

 
  deleteDirectory: (dirId: string) =>
    api.delete<unknown, ApiResponse<null>>(`/directories/${dirId}`),
};