import { HardDrive } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

interface StorageMeterProps {
  usedBytes: number;
  maxBytes: number;
  collapsed?: boolean;
  className?: string;
}

export function StorageMeter({
  usedBytes,
  maxBytes,
  collapsed = false,
  className,
}: StorageMeterProps) {
  const safeMax = maxBytes > 0 ? maxBytes : 1;
  const safeUsed = Math.max(0, usedBytes);
  const rawPercent = (safeUsed / safeMax) * 100;
  const clampedPercent = Math.min(100, Math.round(rawPercent * 10) / 10);

  const barColorClass =
    rawPercent >= 95
      ? "bg-danger"
      : rawPercent >= 80
        ? "bg-warning"
        : "bg-brand";

  const statusTextClass =
    rawPercent >= 95
      ? "text-danger"
      : rawPercent >= 80
        ? "text-warning"
        : "text-text-secondary";

  if (collapsed) {
    const title = `${formatBytes(safeUsed)} of ${formatBytes(maxBytes)} used (${Math.round(clampedPercent)}%)`;
    return (
      <div
        title={title}
        className={cn("flex flex-col items-center gap-2 py-1.5", className)}
      >
        <HardDrive
          className={cn("h-5 w-5", statusTextClass)}
          aria-hidden="true"
        />
        <div
          role="progressbar"
          aria-label="Storage used"
          aria-valuemin={0}
          aria-valuemax={maxBytes}
          aria-valuenow={Math.min(safeUsed, maxBytes)}
          className="h-2 w-10 overflow-hidden rounded-full bg-subtle"
        >
          <div
            className={cn("h-full rounded-full transition-all", barColorClass)}
            style={{ width: `${clampedPercent}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-border-default bg-canvas p-4 shadow-none",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-text-primary">
          <HardDrive
            className="h-4 w-4 text-text-secondary"
            aria-hidden="true"
          />
          Storage
        </span>
        <span
          className={cn(
            "font-mono text-xs font-semibold tabular-nums",
            statusTextClass,
          )}
        >
          {Math.round(clampedPercent)}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Storage used"
        aria-valuemin={0}
        aria-valuemax={maxBytes}
        aria-valuenow={Math.min(safeUsed, maxBytes)}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-subtle"
      >
        <div
          className={cn("h-full rounded-full transition-all", barColorClass)}
          style={{ width: `${clampedPercent}%` }}
        />
      </div>

      <p className="mt-2.5 font-mono text-xs leading-4 text-text-muted tabular-nums">
        {formatBytes(safeUsed)} of {formatBytes(maxBytes)} used
      </p>
    </div>
  );
}