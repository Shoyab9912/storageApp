import { CreditCard, Loader2, Pause, Play, XCircle } from "lucide-react";
import type { SubscriptionStatusResponse } from "@/api/subscription.api";
import { Button } from "@/components/ui/button";
import {
  useSubscription,
  useSubscriptionMutations,
} from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import {  formatDate } from "@/lib/format";

type ActiveSubscription = NonNullable<
  SubscriptionStatusResponse["subscription"]
>;

const UNPAID_STATUSES = ["creating", "created", "failed"];
const CANCELLABLE_STATUSES = ["active", "paused", "authenticated"];

function getStatusBadgeClass(status: string): string {
  if (status === "active") return "bg-emerald-50 text-emerald-700";
  if (status === "paused") return "bg-amber-50 text-amber-700";
  if (status === "cancelled") return "bg-red-50 text-red-700";
  return "bg-subtle text-text-secondary";
}

function getStatusDescription(subscription: ActiveSubscription): string {
  if (subscription.gracePeriodEndsAt) {
    return `Grace period until ${formatDate(subscription.gracePeriodEndsAt)}.`;
  }
  if (subscription.status === "paused") return "Subscription is paused.";
  if (subscription.status === "active") return "Subscription is active.";
  return "";
}

export function ActiveSubscriptionCard() {
  const { data: subData } = useSubscription();
  const { pauseMutation, resumeMutation, cancelMutation } =
    useSubscriptionMutations();

  const subscription = subData?.subscription;
  if (!subscription || UNPAID_STATUSES.includes(subscription.status)) {
    return null;
  }

  const status = subscription.status;
  const isAnyActionPending =
    pauseMutation.isPending ||
    resumeMutation.isPending ||
    cancelMutation.isPending;

  const canCancel = CANCELLABLE_STATUSES.includes(status);
  const description = getStatusDescription(subscription);

  return (
    <section
      aria-label="Active Subscription"
      className="rounded-xl border border-border-default bg-canvas p-5 shadow-none"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard
              className="h-5 w-5 text-text-secondary"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-text-primary capitalize">
              {subscription.tier ?? "Standard"} Plan (
              {subscription.interval ?? "cycle"})
            </h2>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
                getStatusBadgeClass(status),
              )}
            >
              {status}
            </span>
          </div>
          {description && (
            <p className="mt-1 text-xs text-text-muted">{description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === "active" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isAnyActionPending}
              onClick={() => pauseMutation.mutate()}
              className="h-8 gap-1.5 text-xs text-text-secondary"
            >
              {pauseMutation.isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Pause
            </Button>
          )}

          {status === "paused" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isAnyActionPending}
              onClick={() => resumeMutation.mutate()}
              className="h-8 gap-1.5 text-xs text-emerald-600"
            >
              {resumeMutation.isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Resume
            </Button>
          )}

          {canCancel && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isAnyActionPending}
              onClick={() => cancelMutation.mutate()}
              className="h-8 gap-1.5 text-xs text-danger hover:bg-danger-tint"
            >
              {cancelMutation.isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Cancel
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}