import { api } from "@/api/client.api";
import type {
  ApiResponse,
  CursorParams,
  PublicNestedFileResponse,
  PublicShareDirectoryResponse,
  PublicShareFileResponse,
  PublicShareResponse,
  ResourceType,
  SharedWithMeItem,
  SharedWithMeResponse,
  ShareLinkInfo,
  SharePermission,
  ShareRecord,
  ShareViaEmailPayload,
} from "@/types/api";

export type {
  PublicShareDirectoryResponse,
  PublicShareFileResponse,
  PublicShareResponse,
  ResourceType as ShareResourceType,
  SharedWithMeItem,
  SharePermission,
};

export function isPublicShareFile(
  data: PublicShareResponse,
): data is PublicShareFileResponse {
  return data.resourceType === "file";
}

export const shareApi = {
  getSharedWithMe: (params?: CursorParams, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<SharedWithMeResponse>>(
      "/shares/shared-with-me",
      { params, signal },
    ),

  shareViaEmail: (
    resourceType: ResourceType,
    resourceId: string,
    payload: ShareViaEmailPayload,
  ) =>
    api.post<unknown, ApiResponse<ShareRecord>>(
      `/shares/${resourceType}/${resourceId}`,
      payload,
    ),

  getSharedUsers: (
    resourceType: ResourceType,
    resourceId: string,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<ShareRecord[]>>(
      `/shares/${resourceType}/${resourceId}`,
      { signal },
    ),

  updatePermission: (
    resourceType: ResourceType,
    resourceId: string,
    userId: string,
    permission: SharePermission,
  ) =>
    api.patch<unknown, ApiResponse<ShareRecord>>(
      `/shares/${resourceType}/${resourceId}/${userId}`,
      { permission },
    ),

  revokeUserAccess: (
    resourceType: ResourceType,
    resourceId: string,
    userId: string,
  ) =>
    api.delete<unknown, ApiResponse<null>>(
      `/shares/${resourceType}/${resourceId}/${userId}`,
    ),

  createShareLink: (
    resourceType: ResourceType,
    resourceId: string,
    expiresIn: number,
  ) =>
    api.post<unknown, ApiResponse<ShareLinkInfo>>(
      `/shares/${resourceType}/${resourceId}/link`,
      { expiresIn },
    ),

  getShareLink: (
    resourceType: ResourceType,
    resourceId: string,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<ShareLinkInfo>>(
      `/shares/${resourceType}/${resourceId}/link`,
      { signal },
    ),

  revokeShareLink: (resourceType: ResourceType, resourceId: string) =>
    api.delete<unknown, ApiResponse<null>>(
      `/shares/${resourceType}/${resourceId}/link`,
    ),

  getPublicShare: (
    token: string,
    params?: CursorParams & { action?: "download" },
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<PublicShareResponse>>(`/shares/${token}`, {
      params,
      signal,
    }),

  getPublicDirectory: (
    token: string,
    dirId: string,
    params?: CursorParams,
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<PublicShareDirectoryResponse>>(
      `/shares/${token}/directories/${dirId}`,
      { params, signal },
    ),

  getPublicNestedFile: (
    token: string,
    fileId: string,
    action?: "download",
    signal?: AbortSignal,
  ) =>
    api.get<unknown, ApiResponse<PublicNestedFileResponse>>(
      `/shares/${token}/files/${fileId}`,
      {
        params: action ? { action } : undefined,
        signal,
      },
    ),
};