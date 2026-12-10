import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { PlanCard } from "@/components/billing/PlanCard";
import { SwitchPlanDialog } from "@/components/billing/SwitchPlanDialog";
import { Button } from "@/components/ui/button";
import { type PlanItem, PLANS } from "@/config/plans";
import { AUTH_QUERY_KEY, useAuth } from "@/hooks/useAuth";
import {
  subscriptionKeys,
  useCreateSubscription,
  useSubscription,
} from "@/hooks/useSubscription";
import { openSubscriptionCheckout } from "@/lib/razorpay";
import { cn } from "@/lib/utils";
import type {
  BillingInterval,
  SubscriptionTier,
} from "@/types/api";

const SUBSCRIBED_STATUSES = [
  "active",
  "authenticated",
  "pending",
  "paused",
  "halted",
];

function isCurrentPlan(
  plan: PlanItem,
  interval: BillingInterval,
  isSubscribed: boolean,
  currentTier?: SubscriptionTier | null,
  currentInterval?: BillingInterval | null,
): boolean {
  if (!isSubscribed) {
    return plan.tier === "free";
  }
  return currentTier === plan.tier && currentInterval === interval;
}

function isPlanDowngradeBlocked(
  plan: PlanItem,
  isSubscribed: boolean,
  totalUsedBytes: number,
): boolean {
  if (!isSubscribed) return false;
  if (plan.tier === "free") return false;
  return totalUsedBytes > plan.quotaBytes;
}

export function AvailablePlansSection() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const createSubscription = useCreateSubscription();

  const { data: planMeta } = useSubscription((data) => {
    const sub = data.subscription;
    const status = sub?.status ?? null;
    const isSubscribed = Boolean(
      status && SUBSCRIBED_STATUSES.includes(status),
    );
    return {
      isSubscribed,
      status,
      tier: sub?.tier ?? null,
      interval: sub?.interval ?? null,
    };
  });

  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [pendingSwitchTier, setPendingSwitchTier] =
    useState<SubscriptionTier | null>(null);

  const isSubscribed = planMeta?.isSubscribed ?? false;
  const totalUsedBytes = user?.usedStorageInBytes ?? 0;

  const loadingTier: SubscriptionTier | null = createSubscription.isPending
    ? (createSubscription.variables?.tier ?? null)
    : null;
  const isAnyPlanLoading = loadingTier !== null;

  const handleSelectPlan = async (tier: SubscriptionTier) => {
    if (isSubscribed) {
      setPendingSwitchTier(tier);
      return;
    }

    try {
      const created = await createSubscription.mutateAsync({ tier, interval });
      const opened = await openSubscriptionCheckout({
        subscriptionId: created.subscriptionId,
        tier,
        interval,
        onSuccess: () => {
          toast.success("Payment submitted. Confirming your subscription…");
          void queryClient.invalidateQueries({
            queryKey: subscriptionKeys.current(),
          });
          void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
        },
      });

      if (!opened) {
        toast.error("Unable to open Razorpay checkout.");
      }
    } catch {
      // Error toast is already handled inside useCreateSubscription.onError
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            Available Plans
          </h2>
          <p className="text-xs text-text-secondary">
            Choose a storage tier and billing cycle.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-border-default bg-subtle/70 p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setInterval("monthly")}
            className={cn(
              "h-7 rounded-md px-3 text-xs font-medium",
              interval === "monthly"
                ? "bg-canvas text-text-primary shadow-none"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            Monthly
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setInterval("yearly")}
            className={cn(
              "h-7 rounded-md px-3 text-xs font-medium",
              interval === "yearly"
                ? "bg-canvas text-text-primary shadow-none"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            Yearly
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.tier}
            plan={plan}
            interval={interval}
            isCurrent={isCurrentPlan(
              plan,
              interval,
              isSubscribed,
              planMeta?.tier,
              planMeta?.interval,
            )}
            isSubscribed={isSubscribed}
            isDowngradeBlocked={isPlanDowngradeBlocked(
              plan,
              isSubscribed,
              totalUsedBytes,
            )}
            isLoading={loadingTier === plan.tier}
            isDisabled={isAnyPlanLoading}
            onSelect={(tier) => void handleSelectPlan(tier)}
          />
        ))}
      </div>

      <SwitchPlanDialog
        targetTier={pendingSwitchTier}
        targetInterval={interval}
        currentStatus={planMeta?.status ?? null}
        currentTier={planMeta?.tier ?? null}
        currentInterval={planMeta?.interval ?? null}
        onClose={() => setPendingSwitchTier(null)}
      />
    </div>
  );
}
