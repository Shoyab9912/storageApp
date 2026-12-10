import { HardDrive } from "lucide-react";
import { Link } from "react-router";
import { FREE_QUOTA_BYTES } from "@/config/plans";
import { useAuth } from "@/hooks/useAuth";
import { formatBytes } from "@/lib/format";

export function StorageUsageCard() {
  const { user } = useAuth();

  const totalUsedBytes = user?.usedStorageInBytes ?? 0;
  const binBytes = user?.binStorageInBytes ?? 0;
  const activeBytes = Math.max(0, totalUsedBytes - binBytes);
  const maxBytes = user?.maxStorageInBytes ?? FREE_QUOTA_BYTES;

  const activePercent = Math.min(
    100,
    Math.round((activeBytes / maxBytes) * 100),
  );
  const binPercent = Math.min(
    100 - activePercent,
    Math.round((binBytes / maxBytes) * 100),
  );

  return (
    <section
      aria-label="Storage Breakdown"
      className="rounded-xl border border-border-default bg-canvas p-5 shadow-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <HardDrive className="h-5 w-5 text-brand" aria-hidden="true" />
          <h2 className="text-base font-semibold text-text-primary">
            Storage Usage
          </h2>
        </div>
        <div className="text-xs text-text-secondary tabular-nums">
          <span className="font-semibold text-text-primary">
            {formatBytes(totalUsedBytes)}
          </span>{" "}
          of {formatBytes(maxBytes)} used
        </div>
      </div>

      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-subtle">
        <div className="flex h-full w-full">
          <div
            style={{ width: `${activePercent}%` }}
            className="bg-brand transition-all duration-300"
          />
          <div
            style={{ width: `${binPercent}%` }}
            className="bg-amber-500 transition-all duration-300"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs text-text-muted">
        <div className="flex items-center gap-4 tabular-nums">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-brand" />
            Active: {formatBytes(activeBytes)}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Bin: {formatBytes(binBytes)}
          </span>
        </div>
        {binBytes > 0 && (
          <Link
            to="/bin"
            className="text-xs font-medium text-brand hover:underline"
          >
            Empty Bin to free space &rarr;
          </Link>
        )}
      </div>
    </section>
  );
}