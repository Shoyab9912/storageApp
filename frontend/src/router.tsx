import { createBrowserRouter, Navigate } from "react-router";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PublicRoute } from "@/components/auth/PublicRoute";
import {
  LazyAdminPage,
  LazyBillingPage,
  LazyBinPage,
  LazyPublicSharePage,
  LazySharedPage,
} from "@/components/common/LazyPages";
import { AppShell } from "@/components/layout/AppShell";
import { setNavigate } from "@/lib/navigation";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "@/pages/auth/RegisterPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { VerifyOtpPage } from "@/pages/auth/VerifyOtpPage";
import { DrivePage } from "@/pages/drive/DrivePage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { RouteErrorPage } from "@/pages/RouteErrorPage";
import { SettingsPage } from "@/pages/settings/SettingsPage";

export const router = createBrowserRouter([
  {
    element: <PublicRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/verify-otp", element: <VerifyOtpPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: "/", element: <Navigate to="/drive" replace /> },
          { path: "/drive", element: <DrivePage /> },
          { path: "/drive/folder/:dirId", element: <DrivePage /> },
          { path: "/shared", element: <LazySharedPage /> },
          { path: "/bin", element: <LazyBinPage /> },
          { path: "/billing", element: <LazyBillingPage /> },
          { path: "/settings", element: <SettingsPage /> },
          {
            element: <AdminRoute />,
            children: [{ path: "/admin", element: <LazyAdminPage /> }],
          },
        ],
      },
    ],
  },
  {
    path: "/shares/:token",
    element: <LazyPublicSharePage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/shares/:token/folder/:dirId",
    element: <LazyPublicSharePage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);

setNavigate((to, options) => router.navigate(to, options));