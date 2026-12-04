import axios from "axios";
import { api } from "@/api/client.api";
import type {
  ApiResponse,
  BinFilesResponse,
  CursorParams,
  DirectoryFilesResponse,
  FileDownloadResponse,
  FileItem,
  FileUrlResponse,
  RenameFileResponse,
  UploadCompletePayload,
  UploadInitiatePayload,
  UploadInitiateResponse,
} from "@/types/api";

export const fileApi = {
  getDirectoryFiles: (
    dirId: string,
    params?: CursorParams,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<DirectoryFilesResponse>>(
      `/directories/${dirId}/files`,
      { params, signal },
    ),

  initiateUpload: (payload: UploadInitiatePayload) =>
    api.post<unknown, ApiResponse<UploadInitiateResponse>>(
      "/files/upload/initiate",
      payload,
    ),

  uploadToS3: (
    uploadSignedUrl: string,
    file: File,
    onUploadProgress?: (percent: number) => void,
    signal?: AbortSignal,
  ) =>
    axios.put(uploadSignedUrl, file, {
      withCredentials: false,
      signal,
      headers: {
        "Content-Type": file.type || "application/octet-stream",
      },
      onUploadProgress: (event) => {
        if (!onUploadProgress) return;
        const total = event.total || file.size;
        if (!total) return;
        const percent = Math.min(100, Math.round((event.loaded / total) * 100));
        onUploadProgress(percent);
      },
    }),

  completeUpload: (payload: UploadCompletePayload) =>
    api.post<unknown, ApiResponse<null>>("/files/upload/complete", payload),

  cancelUpload: (fileId: string) =>
    api.delete<unknown, ApiResponse<null>>(`/files/cancel/${fileId}`),

  getPreviewUrl: (fileId: string, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<FileUrlResponse>>(`/files/${fileId}`, {
      signal,
    }),

  getDownloadUrl: (fileId: string, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<FileDownloadResponse>>(
      `/files/${fileId}/download`,
      {
        params: { action: "download" },
        signal,
      },
    ),

  renameFile: (fileId: string, newFilename: string) =>
    api.patch<unknown, ApiResponse<RenameFileResponse>>(`/files/${fileId}`, {
      newFilename,
    }),

  moveFile: (fileId: string, targetDirId: string) =>
    api.patch<unknown, ApiResponse<FileItem>>(`/files/${fileId}/move`, {
      targetDirId,
    }),

  softDeleteFile: (fileId: string) =>
    api.delete<unknown, null>(`/files/${fileId}`),

  getBinFiles: (params?: CursorParams, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<BinFilesResponse>>("/files/bin", {
      params,
      signal,
    }),

  getBinFileUrl: (fileId: string, download = false, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<FileUrlResponse>>(`/files/bin/${fileId}`, {
      params: download ? { download: true } : undefined,
      signal,
    }),

  restoreBinFile: (fileId: string) =>
    api.patch<unknown, ApiResponse<null>>(`/files/bin/${fileId}/restore`),

  permanentDeleteBinFile: (fileId: string) =>
    api.delete<unknown, null>(`/files/bin/${fileId}`),

  emptyBin: () => api.delete<unknown, null>("/files/bin"),
};
