import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCw,
  X,
} from "lucide-react";
import { getFileIcon } from "@/components/drive/drive.types";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UploadItem } from "@/stores/useUploadStore";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

interface UploadDrawerItemProps {
  item: UploadItem;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}

export function UploadDrawerItem({
  item,
  onCancel,
  onRetry,
  onRemove,
}: UploadDrawerItemProps) {
  const extension = item.name.includes(".")
    ? item.name.slice(item.name.lastIndexOf("."))
    : "";
  const { Icon, className: iconClass } = getFileIcon(extension);

  const isActive =
    item.status === "queued" ||
    item.status === "initiating" ||
    item.status === "uploading" ||
    item.status === "completing";

  const statusText = (() => {
    switch (item.status) {
      case "queued":
        return "Queued";
      case "initiating":
        return "Preparing…";
      case "uploading":
        return `${item.progress}%`;
      case "completing":
        return "Verifying…";
      case "completed":
        return "Uploaded";
      case "cancelled":
        return "Cancelled";
      case "error":
        return item.error ?? "Upload failed";
    }
  })();

  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <Icon
            className={cn("mt-0.5 h-4 w-4 shrink-0", iconClass)}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-text-primary">
              {item.name}
            </p>
            <div className="mt-0.5 flex items-center gap-2 text-xs tabular-nums">
              <span className="text-text-muted">{formatBytes(item.size)}</span>
              <span className="text-border-default" aria-hidden="true">
                •
              </span>
              <span
                className={cn(
                  "truncate",
                  item.status === "error"
                    ? "font-medium text-danger"
                    : item.status === "completed"
                      ? "font-medium text-success"
                      : "text-text-secondary",
                )}
              >
                {statusText}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {item.status === "completed" && (
            <CheckCircle2
              className="h-4 w-4 text-success"
              aria-label="Upload completed"
            />
          )}

          {(item.status === "initiating" || item.status === "completing") && (
            <Loader2
              className="h-4 w-4 animate-spin text-brand"
              aria-hidden="true"
            />
          )}

          {item.status === "error" && (
            <>
              <AlertCircle
                className="h-4 w-4 text-danger"
                aria-hidden="true"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onRetry(item.id)}
                aria-label={`Retry uploading ${item.name}`}
                className={cn(
                  "h-7 w-7 rounded-md text-text-secondary hover:bg-subtle hover:text-text-primary",
                  FOCUS_RING,
                )}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </>
          )}

          {isActive ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onCancel(item.id)}
              aria-label={`Cancel uploading ${item.name}`}
              className={cn(
                "h-7 w-7 rounded-md text-text-muted hover:bg-danger-tint hover:text-danger",
                FOCUS_RING,
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onRemove(item.id)}
              aria-label={`Dismiss ${item.name}`}
              className={cn(
                "h-7 w-7 rounded-md text-text-muted hover:bg-subtle hover:text-text-primary",
                FOCUS_RING,
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {isActive && (
        <div
          role="progressbar"
          aria-label={`Uploading ${item.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={item.progress}
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-150"
            style={{ width: `${item.progress}%` }}
          />
        </div>
      )}
    </li>
  );
}