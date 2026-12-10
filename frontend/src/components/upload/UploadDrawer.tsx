import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UploadDrawerItem } from "@/components/upload/UploadDrawerItem";
import { cn } from "@/lib/utils";
import { useUploadStore } from "@/stores/useUploadStore";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function UploadDrawer() {
  const items = useUploadStore((s) => s.items);
  const isDrawerOpen = useUploadStore((s) => s.isDrawerOpen);
  const isMinimized = useUploadStore((s) => s.isMinimized);
  const toggleMinimized = useUploadStore((s) => s.toggleMinimized);
  const closeDrawer = useUploadStore((s) => s.closeDrawer);
  const cancelUpload = useUploadStore((s) => s.cancelUpload);
  const retryUpload = useUploadStore((s) => s.retryUpload);
  const removeItem = useUploadStore((s) => s.removeItem);
  const clearFinished = useUploadStore((s) => s.clearFinished);

  if (!isDrawerOpen || items.length === 0) return null;

  const activeCount = items.filter(
    (item) =>
      item.status === "queued" ||
      item.status === "initiating" ||
      item.status === "uploading" ||
      item.status === "completing",
  ).length;

  const completedCount = items.filter(
    (item) => item.status === "completed",
  ).length;

  const hasFinished = items.some(
    (item) =>
      item.status === "completed" ||
      item.status === "error" ||
      item.status === "cancelled",
  );

  const headerTitle =
    activeCount > 0
      ? `Uploading ${activeCount} ${activeCount === 1 ? "item" : "items"}`
      : completedCount > 0
        ? `${completedCount} ${completedCount === 1 ? "upload" : "uploads"} complete`
        : "Uploads";

  return (
    <section
      aria-label="Upload progress"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-40 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border-default bg-canvas shadow-modal"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-default bg-shell px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-semibold text-text-primary tabular-nums">
            {headerTitle}
          </h2>
          {hasFinished && !isMinimized && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFinished}
              className={cn(
                "h-6 shrink-0 rounded px-1.5 text-xs font-medium text-text-secondary hover:bg-subtle hover:text-text-primary",
                FOCUS_RING,
              )}
            >
              Clear
            </Button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleMinimized}
            aria-label={
              isMinimized ? "Expand upload drawer" : "Minimize upload drawer"
            }
            className={cn(
              "h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary",
              FOCUS_RING,
            )}
          >
            {isMinimized ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={closeDrawer}
            aria-label={
              activeCount > 0 ? "Minimize upload drawer" : "Close upload drawer"
            }
            className={cn(
              "h-8 w-8 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary",
              FOCUS_RING,
            )}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <ul className="max-h-72 divide-y divide-border-default overflow-y-auto">
          {items.map((item) => (
            <UploadDrawerItem
              key={item.id}
              item={item}
              onCancel={(id) => void cancelUpload(id)}
              onRetry={retryUpload}
              onRemove={removeItem}
            />
          ))}
        </ul>
      )}
    </section>
  );
}