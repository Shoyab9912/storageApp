import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-border-default bg-canvas px-6 py-14 text-center">
      <Icon
        className="mx-auto h-8 w-8 text-text-muted"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm font-semibold text-text-primary">{title}</p>
      {description && (
        <p className="mt-1 text-xs text-text-muted">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}