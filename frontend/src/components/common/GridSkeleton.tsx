const CARD_KEYS = [
  "grid-sk-1",
  "grid-sk-2",
  "grid-sk-3",
  "grid-sk-4",
  "grid-sk-5",
  "grid-sk-6",
  "grid-sk-7",
  "grid-sk-8",
] as const;

interface GridSkeletonProps {
  cards?: number;
  label?: string;
}

export function GridSkeleton({
  cards = 8,
  label = "Loading items",
}: GridSkeletonProps) {
  return (
    <div
      aria-label={label}
      className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]"
    >
      {CARD_KEYS.slice(0, cards).map((key) => (
        <div
          key={key}
          className="rounded-lg border border-border-default bg-canvas p-3 shadow-none"
        >
          <div className="h-5 w-5 animate-pulse rounded bg-subtle" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-subtle" />
          <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-subtle" />
        </div>
      ))}
    </div>
  );
}