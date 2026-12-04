import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { navigateTo } from "@/lib/navigation";
import type { ApiErrorResponse } from "@/types/api";

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong",
): string {
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export function handleGlobalApiError(
  error: unknown,
  meta?: Record<string, unknown>,
) {
  if (meta?.silentError) return;

  if (isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;

    if (status === 507) {
      toast.error(serverMessage ?? "Storage quota exceeded", {
        id: "quota-exceeded",
        action: {
          label: "Upgrade Plan",
          onClick: () => {
            navigateTo("/billing");
          },
        },
      });
      return;
    }

    if (status === 429) {
      toast.error(serverMessage ?? "Too many requests. Please wait a moment.", {
        id: "rate-limit",
      });
      return;
    }

    if (status === 403) {
      toast.error(serverMessage ?? "You don't have permission to do this.", {
        id: "forbidden",
      });
      return;
    }
  }

  toast.error(getApiErrorMessage(error));
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (isAxiosError(error) && error.response?.status === 429) {
        handleGlobalApiError(error, query.meta);
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      handleGlobalApiError(error, mutation.meta);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (isAxiosError(error)) {
          const status = error.response?.status;
          if (status && status >= 400 && status < 500) return false;
        }
        return failureCount < 1;
      },
    },
    mutations: {
      retry: false,
    },
  },
});