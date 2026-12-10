import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}

export function ErrorState({
  title,
  message,
  onRetry,
  action,
}: ErrorStateProps) {
  return (
    <div className="rounded-xl border border-border-default bg-canvas p-8 text-center shadow-none">
      {title && (
        <p className="mb-1.5 text-base font-semibold text-text-primary">
          {title}
        </p>
      )}
      <p role="alert" className="text-sm font-medium text-danger">
        {message}
      </p>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="mt-4 h-9 rounded-md border-border-default bg-canvas text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
        >
          Try again
        </Button>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}