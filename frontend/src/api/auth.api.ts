import { api } from "@/api/client.api";
import type {
  ApiResponse,
  ForgotPasswordPayload,
  GoogleLoginPayload,
  LoginPayload,
  RegisterPayload,
  ResendOtpPayload,
  VerifyOtpPayload,
  ResetPasswordPayload
} from "@/types/api";

export const authApi = {
  register: (payload: RegisterPayload) =>
    api.post<unknown, ApiResponse<{ email: string }>>(
      "/auth/register",
      payload,
    ),

  verifyOtp: (payload: VerifyOtpPayload) =>
    api.post<unknown, ApiResponse<null>>("/auth/verify-otp", payload),

  resendOtp: (payload: ResendOtpPayload) =>
    api.post<unknown, ApiResponse<null>>("/auth/resend-otp", payload),

  login: (payload: LoginPayload) =>
    api.post<unknown, ApiResponse<Record<string, never>>>(
      "/auth/login",
      payload,
    ),

  logout: () => api.post<unknown, ApiResponse<null>>("/auth/logout"),

  forgotPassword: (payload: ForgotPasswordPayload) =>
    api.post<unknown, ApiResponse<null>>("/auth/forgot-password", payload),

  resetPassword: (payload: ResetPasswordPayload) =>
    api.post<ApiResponse<null>>("/auth/reset-password", payload),

  loginWithGoogle: (payload: GoogleLoginPayload) =>
    api.post<unknown, ApiResponse<null>>("/auth/google", payload),

  getGithubLoginUrl: () => `${import.meta.env.VITE_API_URL}/auth/github`,
};
