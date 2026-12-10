export function RouteProgressBar() {
  return (
    <div
      role="progressbar"
      aria-label="Loading"
      className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-brand/20"
    >
      <div className="h-full w-1/3 animate-[slide_1s_ease-in-out_infinite] bg-brand" />
    </div>
  );
}

export function PageFallback() {
  return (
    <>
      <RouteProgressBar />
      <div
        role="status"
        aria-label="Loading page"
        className="mx-auto w-full max-w-6xl space-y-5"
      >
        <div className="space-y-2">
          <div className="h-7 w-44 animate-pulse rounded-md bg-subtle" />
          <div className="h-3.5 w-72 animate-pulse rounded-md bg-subtle" />
        </div>

        <div className="overflow-hidden rounded-lg border border-border-default bg-canvas">
          <div className="divide-y divide-border-default">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 px-4 py-3.5"
              >
                <div className="flex w-2/5 items-center gap-3">
                  <div className="h-4 w-4 shrink-0 animate-pulse rounded bg-subtle" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-subtle" />
                </div>
                <div className="hidden h-4 w-28 animate-pulse rounded bg-subtle md:block" />
                <div className="hidden h-4 w-20 animate-pulse rounded bg-subtle md:block" />
                <div className="h-7 w-16 animate-pulse rounded-md bg-subtle" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export function PublicShareContentSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading shared content"
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-48 animate-pulse rounded-md bg-subtle" />
        <div className="h-5 w-20 animate-pulse rounded-full bg-subtle" />
      </div>

      <div className="overflow-hidden rounded-lg border border-border-default bg-canvas">
        <div className="divide-y divide-border-default">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 px-4 py-3.5"
            >
              <div className="flex w-1/2 items-center gap-3">
                <div className="h-4 w-4 shrink-0 animate-pulse rounded bg-subtle" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-subtle" />
                  <div className="h-3 w-16 animate-pulse rounded bg-subtle" />
                </div>
              </div>
              <div className="h-8 w-24 animate-pulse rounded-md bg-subtle" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PublicShareFallback() {
  return (
    <>
      <RouteProgressBar />
      <div className="flex min-h-screen flex-col bg-shell">
        <div className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border-default bg-canvas px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
            <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
          </div>
          <div className="h-9 w-20 animate-pulse rounded-md bg-subtle" />
        </div>

        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col p-4 sm:p-6">
          <PublicShareContentSkeleton />
        </div>
      </div>
    </>
  );
}

export function BillingFallback() {
  return (
    <>
      <RouteProgressBar />
      <div
        role="status"
        aria-label="Loading billing"
        className="mx-auto w-full max-w-5xl space-y-8 pb-12"
      >
        {/* Header */}
        <div className="space-y-2">
          <div className="h-7 w-44 animate-pulse rounded-md bg-subtle" />
          <div className="h-3.5 w-80 max-w-full animate-pulse rounded-md bg-subtle" />
        </div>

        {/* StorageUsageCard placeholder */}
        <div className="space-y-4 rounded-xl border border-border-default bg-canvas p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="h-4 w-32 animate-pulse rounded bg-subtle" />
            <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
          </div>
          <div className="h-2.5 w-full animate-pulse rounded-full bg-subtle" />
          <div className="h-3 w-48 animate-pulse rounded bg-subtle" />
        </div>

        {/* ActiveSubscriptionCard placeholder */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-default bg-canvas p-5">
          <div className="space-y-2">
            <div className="h-4 w-40 animate-pulse rounded bg-subtle" />
            <div className="h-3 w-56 animate-pulse rounded bg-subtle" />
          </div>
          <div className="h-9 w-28 animate-pulse rounded-md bg-subtle" />
        </div>

        {/* AvailablePlansSection placeholder */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="h-5 w-36 animate-pulse rounded bg-subtle" />
            <div className="h-9 w-44 animate-pulse rounded-lg bg-subtle" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="space-y-4 rounded-xl border border-border-default bg-canvas p-5"
              >
                <div className="space-y-2">
                  <div className="h-5 w-24 animate-pulse rounded bg-subtle" />
                  <div className="h-7 w-28 animate-pulse rounded bg-subtle" />
                </div>
                <div className="space-y-2 pt-2">
                  <div className="h-3.5 w-full animate-pulse rounded bg-subtle" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-subtle" />
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-subtle" />
                </div>
                <div className="h-9 w-full animate-pulse rounded-md bg-subtle" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}