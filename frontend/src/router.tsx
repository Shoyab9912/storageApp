import { createBrowserRouter, Navigate } from "react-router";
import { PublicRoute } from "@/components/auth/PublicRoute";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { setNavigate } from "@/lib/navigation";
import { LoginPage } from "@/pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { VerifyOtpPage } from "@/pages/auth/VerifyOtpPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/auth/ResetPasswordPage";
import { AppShell } from "./components/layout/AppShell";
import { DrivePage } from "./pages/drive/DrivePage";


function PlaceholderView({ title }: { title: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-shell p-6">
      <div className="w-full max-w-md rounded-xl border border-border-default bg-canvas p-6 text-center">
        <h1 className="text-[22px] leading-[28px] font-semibold text-text-primary">
          {title}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          Route wired — ready for its dedicated view in the next build step.
        </p>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    element: <PublicRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/verify-otp", element: <VerifyOtpPage /> },
      {
        path: "/forgot-password",
        element: <ForgotPasswordPage />,
      },
      {
        path: "/reset-password",
        element: <ResetPasswordPage/>,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: "/", element: <Navigate to="/drive" replace /> },
         { path: "/drive", element: <DrivePage /> },
          { path: "/drive/folder/:dirId", element: <DrivePage /> },
          {
            path: "/shared",
            element: <PlaceholderView title="Shared with me" />,
          },
          { path: "/bin", element: <PlaceholderView title="Bin" /> },
          {
            path: "/billing",
            element: <PlaceholderView title="Billing & Storage" />,
          },
          {
            path: "/settings",
            element: <PlaceholderView title="Account Settings" />,
          },
        ],
      },
    ],
  },
  {
    path: "/shares/:token",
    element: <PlaceholderView title="Shared Item" />,
  },
  {
    path: "/shares/:token/folder/:dirId",
    element: <PlaceholderView title="Shared Folder" />,
  },
  {
    path: "*",
    element: <Navigate to="/drive" replace />,
  },
]);

setNavigate((to, options) => router.navigate(to, options));