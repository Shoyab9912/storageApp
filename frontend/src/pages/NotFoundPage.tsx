import { ArrowLeft, FileQuestion, FolderOpen } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-shell px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-border-default bg-canvas p-8 text-center shadow-none">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-border-default bg-subtle text-text-secondary">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-5 font-mono text-xs font-semibold tracking-wider text-brand uppercase tabular-nums">
          Error 404
        </p>

        <h1 className="mt-1.5 text-[22px] leading-7 font-semibold tracking-tight text-text-primary">
          Page not found
        </h1>

        <p className="mt-2 text-sm leading-5 text-text-secondary">
          The page you are looking for does not exist, was removed, or the link
          is incorrect.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
            className="h-10 gap-2 rounded-md border-border-default text-sm text-text-secondary hover:bg-subtle hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go back
          </Button>

          <Button
            type="button"
            onClick={() => navigate("/drive", { replace: true })}
            className="h-10 gap-2 rounded-md bg-brand text-sm text-white hover:bg-brand-hover"
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            My Drive
          </Button>
        </div>
      </div>
    </div>
  );
}