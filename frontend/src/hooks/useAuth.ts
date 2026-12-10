import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router";
import { authApi } from "@/api/auth.api";
import { getCookie } from "@/api/client.api";
import { userApi } from "@/api/user.api";
import type {
  ForgotPasswordPayload,
  GoogleLoginPayload,
  LoginPayload,
  RegisterPayload,
  ResendOtpPayload,
  ResetPasswordPayload,
  VerifyOtpPayload,
} from "@/types/api";

export const meQueryOptions = queryOptions({
  queryKey: ["me"] as const,
  queryFn: async ({ signal }) => (await userApi.getMe(signal)).data,
  staleTime: 1000 * 60 * 30,
  gcTime: 1000 * 60 * 45,
  retry: false,
  meta: { silentError: true },
});

export const AUTH_QUERY_KEY = meQueryOptions.queryKey;

export function useAuth() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const hasSessionCookie = Boolean(getCookie("csrfToken"));

  const {
    data: user = null,
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery({
    ...meQueryOptions,
    enabled: hasSessionCookie,
  });

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    meta: { silentError: true },
    onSettled: () => {
      queryClient.clear();
      navigate("/login", { replace: true });
    },
  });

  return {
    user,
    loading,
    isError,
    error,
    isAuth: Boolean(user),
    refetchUser: refetch,
    logout: logoutMutation.mutate,
    logoutAsync: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
  };
}

function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/drive";
}

export function useAuthMutations() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const finishAuthAndEnterDrive = async () => {
    await queryClient.query({ ...meQueryOptions, staleTime: 0 });
    navigate(safeNext(searchParams.get("next")), { replace: true });
  };

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    meta: { silentError: true },
    onSuccess: finishAuthAndEnterDrive,
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    meta: { silentError: true },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: (payload: VerifyOtpPayload) => authApi.verifyOtp(payload),
    meta: { silentError: true },
    onSuccess: finishAuthAndEnterDrive,
  });

  const resendOtpMutation = useMutation({
    mutationFn: (payload: ResendOtpPayload) => authApi.resendOtp(payload),
    meta: { silentError: true },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: (payload: ForgotPasswordPayload) =>
      authApi.forgotPassword(payload),
    meta: { silentError: true },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (payload: ResetPasswordPayload) =>
      authApi.resetPassword(payload),
    meta: { silentError: true },
    onSuccess: () => navigate("/login", { replace: true }),
  });

  const googleLoginMutation = useMutation({
    mutationFn: (payload: GoogleLoginPayload) =>
      authApi.loginWithGoogle(payload),
    meta: { silentError: true },
    onSuccess: finishAuthAndEnterDrive,
  });

  return {
    loginMutation,
    registerMutation,
    verifyOtpMutation,
    resendOtpMutation,
    forgotPasswordMutation,
    resetPasswordMutation,
    googleLoginMutation,
  };
}