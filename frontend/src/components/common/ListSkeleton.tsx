const ROW_KEYS = [
  "list-sk-1",
  "list-sk-2",
  "list-sk-3",
  "list-sk-4",
  "list-sk-5",
  "list-sk-6",
  "list-sk-7",
  "list-sk-8",
] as const;

interface ListSkeletonProps {
  rows?: number;
  label?: string;
}

export function ListSkeleton({
  rows = 6,
  label = "Loading items",
}: ListSkeletonProps) {
  return (
    <div
      aria-label={label}
      className="divide-y divide-border-default rounded-lg border border-border-default bg-canvas"
    >
      {ROW_KEYS.slice(0, rows).map((key) => (
        <div key={key} className="flex h-11 items-center gap-3 px-3">
          <div className="h-4 w-4 animate-pulse rounded bg-subtle" />
          <div className="h-4 flex-1 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-subtle" />
        </div>
      ))}
    </div>
  );
}