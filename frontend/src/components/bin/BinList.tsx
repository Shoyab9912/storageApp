import { FileText, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { ListSkeleton } from "@/components/common/ListSkeleton";
import { Button } from "@/components/ui/button";
import { daysRemaining, formatBytes, formatDate } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import type { BinFileItem } from "@/types/api";

interface BinListProps {
  files: BinFileItem[];
  showSkeleton: boolean;
  isError: boolean;
  error: unknown;
  restoringFileId: string | null;
  onRetry: () => void;
  onRestore: (fileId: string) => void;
  onRequestDelete: (file: BinFileItem) => void;
}

export function BinList({
  files,
  showSkeleton,
  isError,
  error,
  restoringFileId,
  onRetry,
  onRestore,
  onRequestDelete,
}: BinListProps) {
  if (showSkeleton) {
    return <ListSkeleton rows={6} label="Loading Bin files" />;
  }

  if (isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(error, "Could not load Bin files")}
        onRetry={onRetry}
      />
    );
  }

  if (files.length === 0) {
    return (
      <EmptyState
        icon={Trash2}
        title="Bin is empty"
        description="Deleted files stay here for 30 days before permanent removal."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border-default bg-canvas">
      <div className="hidden grid-cols-[minmax(0,1fr)_96px_116px_116px_92px] items-center gap-3 border-b border-border-default bg-shell px-4 py-2.5 text-xs font-medium text-text-secondary md:grid">
        <span>Name</span>
        <span>Size</span>
        <span>Deleted</span>
        <span>Expires</span>
        <span className="text-right">Actions</span>
      </div>

      <ul className="divide-y divide-border-default">
        {files.map((file) => {
          const remaining = daysRemaining(file.deletedAt);
          const isExpiringSoon = remaining <= 5;
          const isRestoring = restoringFileId === file._id;

          return (
            <li
              key={file._id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-subtle/70 md:grid-cols-[minmax(0,1fr)_96px_116px_116px_92px]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileText
                  className="h-4 w-4 shrink-0 text-file-other"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text-primary">
                    {file.name}
                  </p>
                  <p className="truncate text-xs text-text-muted tabular-nums md:hidden">
                    {formatBytes(file.size)} · {remaining}d left
                  </p>
                </div>
              </div>

              <span className="hidden text-xs text-text-muted tabular-nums md:block">
                {formatBytes(file.size)}
              </span>

              <span className="hidden text-xs text-text-muted tabular-nums md:block">
                {formatDate(file.deletedAt)}
              </span>

              <div className="hidden md:block">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                    isExpiringSoon
                      ? "bg-warning-tint text-warning"
                      : "bg-subtle text-text-secondary",
                  )}
                >
                  {remaining} {remaining === 1 ? "day" : "days"} left
                </span>
              </div>

              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isRestoring}
                  onClick={() => onRestore(file._id)}
                  aria-label={`Restore ${file.name}`}
                  className="h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary"
                >
                  {isRestoring ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRequestDelete(file)}
                  aria-label={`Delete ${file.name} forever`}
                  className="h-8 w-8 rounded-md text-text-muted hover:bg-danger-tint hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}