import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/hooks/useAuth";

export function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) return null;

  const isAdmin = user?.role === "Admin" || user?.role === "Owner";
  if (!isAdmin) {
    return <Navigate to="/drive" replace />;
  }

  return <Outlet />;
}