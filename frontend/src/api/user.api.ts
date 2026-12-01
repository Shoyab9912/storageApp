import { api } from "@/api/client.api";
import type { ApiResponse, UserProfile } from "@/types/api";

export const userApi = {
  getMe: (signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<UserProfile>>("/users/me", { signal }),

  deleteAccount: (userId: string) =>
    api.delete<unknown, ApiResponse<null>>(`/users/${userId}`),
};