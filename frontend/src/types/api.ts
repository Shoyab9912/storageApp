// === Reusable Primitives ===
export interface ApiResponse<T> {
  statusCode: number;
  message: string;
  data: T;
  success: boolean;
}

export interface ApiErrorResponse {
  status?: string;
  message: string;
  errors?: Record<string, string[]>;
}

export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}

export interface NamedEntity {
  _id: string;
  name: string;
}

export interface CursorPagination {
  limit: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface CursorParams {
  cursor?: string | null;
  limit?: number;
}

export type WithPagination<T> = T & {
  pagination: CursorPagination;
};

// === Auth ===
export interface EmailPayload {
  email: string;
}

export interface LoginPayload extends EmailPayload {
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  name: string;
}

export interface VerifyOtpPayload extends EmailPayload {
  otp: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export type ResendOtpPayload = EmailPayload;
export type ForgotPasswordPayload = EmailPayload;

export interface GoogleLoginPayload {
  idToken: string;
}

// === Users ===
export type UserRole = "User" | "Admin" | "Owner";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  profile?: string | null;
  role: UserRole;
  maxStorageInBytes: number;
  usedStorageInBytes: number;
  binStorageInBytes: number;
  rootDirId:string;
}

// === Shared Storage Base ===
interface StorageItemBase extends NamedEntity, Timestamps {
  userId: string;
  size: number;
}

// === Directories ===
export type AccessLevel = "owner" | "editor" | "viewer";

export interface DirectoryItem extends StorageItemBase {
  parentDirId: string | null;
  path: string[];
  binSize?: number;
  access?: AccessLevel;
}

export type BreadcrumbItem = NamedEntity;
export type CreateDirectoryPayload = Pick<DirectoryItem, "name">;

export interface RenameDirectoryPayload {
  newDirName: string;
}

export type DirectoryListResponse = WithPagination<{
  directories: DirectoryItem[];
}>;

export type DirectoryFilesResponse = WithPagination<{
  files: FileItem[];
}>;

export interface DirectoryViewResponse {
  directory: DirectoryItem & { access: AccessLevel };
  breadcrumbs: BreadcrumbItem[];
  childDirectories: DirectoryListResponse;
  directoryFiles: DirectoryFilesResponse;
}

// === Files & Bin ===
export interface FileItem extends StorageItemBase {
  extension: string;
  parentDirId: string;
  isDeleted: boolean;
  deletedAt: string | null;
  isUploading: boolean;
}

export type BinFileItem = Pick<
  FileItem,
  "_id" | "name" | "extension" | "size"
> & {
  deletedAt: string;
};

export type RenameFileResponse = Pick<FileItem, "_id" | "name" | "extension">;

export interface UploadInitiatePayload {
  name: string;
  size: number;
  contentType: string;
  parentDirId?: string;
}

export interface UploadInitiateResponse {
  uploadSignedUrl: string;
  fileId: string;
}

export interface UploadCompletePayload {
  fileId: string;
}

export interface FileDownloadResponse {
  url: string;
  name: string;
}

export interface FileUrlResponse extends FileDownloadResponse {
  extension: string;
}

export interface RenameFilePayload {
  newFilename: string;
}

export interface MoveFilePayload {
  targetDirId: string;
}

export type BinFilesResponse = WithPagination<{
  files: BinFileItem[];
}>;

// === Shares ===
export type SharePermission = "viewer" | "editor";
export type ResourceType = "file" | "directory";

export interface ShareOwner extends NamedEntity {
  email: string;
  picture?: string;
}

export interface PermissionPayload {
  permission: SharePermission;
}

export interface ShareViaEmailPayload extends EmailPayload, PermissionPayload {}
export type UpdateSharePermissionPayload = PermissionPayload;

export interface SharedWithMeItem extends PermissionPayload {
  shareId: string;
  resourceType: ResourceType;
  owner: ShareOwner;
  sharedAt: string;
  resource: FileItem | DirectoryItem;
}

export type SharedWithMeResponse = WithPagination<{
  items: SharedWithMeItem[];
}>;

export interface ShareRecord extends PermissionPayload {
  _id: string;
  resourceId: string;
  resourceType: ResourceType;
  userId: ShareOwner;
  createdAt: string;
}

export interface CreateShareLinkPayload {
  expiresIn: number;
}

export interface ShareLinkInfo {
  link: string;
  permission?: SharePermission;
  expiresAt: string;
}

export interface PublicNestedFileResponse extends PermissionPayload {
  file: FileItem;
  url: string;
}

export interface PublicShareFileResponse extends PublicNestedFileResponse {
  resourceType: "file";
}

export type PublicShareDirectoryResponse = WithPagination<
  PermissionPayload & {
    resourceType?: "directory";
    directory: DirectoryItem;
    directories: DirectoryItem[];
    files: FileItem[];
  }
>;

export type PublicShareResponse =
  | PublicShareFileResponse
  | PublicShareDirectoryResponse;

// === Search ===
export type SearchType = "all" | "file" | "directory";

export interface SearchParams {
  q: string;
  type?: SearchType;
  extension?: string;
  limit?: number;
}

export interface SearchResults {
  query: string;
  directories: DirectoryItem[];
  files: FileItem[];
}

// === Subscriptions ===
export type SubscriptionTier = "basic" | "pro" | "premium";
export type BillingInterval = "monthly" | "yearly";

export type SubscriptionStatus =
  | "creating"
  | "created"
  | "authenticated"
  | "active"
  | "pending"
  | "halted"
  | "paused"
  | "cancelled"
  | "completed"
  | "expired"
  | "failed";

export interface SubscriptionInfo {
  status: SubscriptionStatus;
  planId: string;
  subscriptionId: string;
  gracePeriodEndsAt?: string | null;
  pausedAt?: string | null;
  cancelledAt?: string | null;
  lastChargedAt?: string | null;
}

export interface SubscriptionPlanPayload {
  tier: SubscriptionTier;
  interval: BillingInterval;
}

export interface CreateSubscriptionResponse {
  subscriptionId: string;
  resumeCheckout?: boolean;
}
