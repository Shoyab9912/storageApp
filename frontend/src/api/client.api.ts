import axios, { AxiosError, type AxiosResponse } from "axios";
import { navigateTo } from "@/lib/navigation";

export function getCookie(name: string): string {
  if (typeof document === "undefined" || !document.cookie) return "";
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : "";
}

const apiBaseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";

if (!apiBaseUrl) {
  throw new Error("VITE_API_URL is missing in environment variables");
}

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const method = (config.method || "get").toUpperCase();

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = getCookie("csrfToken");
    if (csrfToken) {
      config.headers = config.headers || {};
      config.headers["x-csrf-token"] = csrfToken;
    }
  }

  return config;
});

const SKIP_401_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/google",
  "/auth/github",
  "/users/me",
];

let isRedirecting = false;

api.interceptors.response.use(
  (response: AxiosResponse) => {
    if (response.status === 204) {
      return null;
    }
    return response.data;
  },
  (error: AxiosError) => {
    const url = error.config?.url ?? "";
    const isExempt =
      SKIP_401_PATHS.some((path) => url.includes(path)) ||
      (typeof window !== "undefined" &&
        (window.location.pathname.startsWith("/shares/") ||
          window.location.pathname === "/login"));

    if (error.response?.status === 401 && !isExempt && !isRedirecting) {
      isRedirecting = true;
      Promise.resolve(navigateTo("/login", { replace: true })).finally(() => {
        isRedirecting = false;
      });
    }

    return Promise.reject(error);
  },
);