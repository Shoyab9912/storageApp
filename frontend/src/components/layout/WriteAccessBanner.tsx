import { AlertTriangle, ShieldAlert } from "lucide-react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

export type WriteAccessMode = "active" | "paused" | "grace" | "readonly";

interface WriteAccessBannerProps {
  mode: WriteAccessMode;
  message?: string;
  className?: string;
}

const DEFAULT_MESSAGES: Record<Exclude<WriteAccessMode, "active">, string> = {
  paused:
    "Your subscription is paused. You can keep using up to 3 GB of free storage or resume your plan anytime.",
  grace:
    "Your subscription is in a grace period. Update billing to keep uninterrupted write access.",
  readonly:
    "Uploads and new folders are disabled because your subscription is inactive or over the free storage limit.",
};

export function WriteAccessBanner({
  mode,
  message,
  className,
}: WriteAccessBannerProps) {
  if (mode === "active") return null;

  const isReadOnly = mode === "readonly";

  return (
    <div
      role={isReadOnly ? "alert" : "status"}
      aria-live={isReadOnly ? "assertive" : "polite"}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 text-xs lg:px-6",
        isReadOnly
          ? "border-danger/30 bg-danger-tint text-danger"
          : "border-warning/30 bg-warning-tint text-warning",
        className,
      )}
    >
      <div className="flex items-center gap-2 font-medium">
        {isReadOnly ? (
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{message ?? DEFAULT_MESSAGES[mode]}</span>
      </div>

      <Link
        to="/billing"
        className={cn(
          "inline-flex h-8 shrink-0 items-center rounded-md px-3 text-xs font-medium text-white underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
          isReadOnly ? "bg-danger" : "bg-warning",
        )}
      >
        Manage billing
      </Link>
    </div>
  );
}