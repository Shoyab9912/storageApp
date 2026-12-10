import { ErrorState } from "@/components/common/ErrorState";

export interface ErrorFallbackProps {
  error: Error | null;
  onRetry: () => void;
}

export function ErrorFallback({ onRetry }: ErrorFallbackProps) {
  return (
    <div className="mx-auto my-8 max-w-md">
      <ErrorState
        title="Something went wrong"
        message="This section encountered an unexpected error. Your files and session are safe."
        onRetry={onRetry}
      />
    </div>
  );
}