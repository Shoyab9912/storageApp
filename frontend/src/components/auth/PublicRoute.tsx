import { Loader2 } from "lucide-react";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/hooks/useAuth";

export function PublicRoute() {
  const { isAuth, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-shell text-text-secondary"
        role="status"
        aria-label="Checking session"
      >
        <Loader2 className="h-5 w-5 animate-spin text-brand" />
      </div>
    );
  }

  if (isAuth) {
    return <Navigate to="/drive" replace />;
  }

  return <Outlet />;
}