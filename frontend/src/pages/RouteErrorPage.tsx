import { useNavigate } from "react-router";
import { ErrorState } from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";

export function RouteErrorPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-shell p-4">
      <div className="w-full max-w-md">
        <ErrorState
          title="Something went wrong"
          message="This page encountered an unexpected error. Your files and session are safe."
          onRetry={() => window.location.reload()}
          action={
            <Button
              type="button"
              onClick={() => navigate("/drive", { replace: true })}
              className="h-9 rounded-md bg-brand text-xs font-medium text-white shadow-none hover:bg-brand-hover"
            >
              Go to Drive
            </Button>
          }
        />
      </div>
    </div>
  );
}