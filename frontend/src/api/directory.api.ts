import { api } from "@/api/client.api";
import type {
  ApiResponse,
  CreateDirectoryPayload,
  CursorParams,
  DirectoryItem,
  DirectoryListResponse,
  DirectoryViewResponse,
  RenameDirectoryPayload,
} from "@/types/api";

export const directoryApi = {
  getDirectory: (
    dirId?: string,
    params?: { limit?: number },
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<DirectoryViewResponse>>(
      dirId ? `/directories/${dirId}` : "/directories",
      { params, signal },
    ),

  getChildDirectories: (
    dirId: string,
    params?: CursorParams,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<DirectoryListResponse>>(
      `/directories/${dirId}/directories`,
      { params, signal },
    ),

  createDirectory: (payload: CreateDirectoryPayload, parentDirId?: string) =>
    api.post<unknown, ApiResponse<DirectoryItem>>(
      parentDirId ? `/directories/${parentDirId}` : "/directories",
      payload,
    ),

  renameDirectory: (dirId: string, payload: RenameDirectoryPayload) =>
    api.patch<unknown, ApiResponse<DirectoryItem>>(
      `/directories/${dirId}`,
      payload,
    ),

  deleteDirectory: (dirId: string) =>
    api.delete<unknown, ApiResponse<null>>(`/directories/${dirId}`),
};