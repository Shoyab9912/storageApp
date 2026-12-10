import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPlanPrice, type PlanItem } from "@/config/plans";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BillingInterval, SubscriptionTier } from "@/types/api";

interface PlanCardProps {
  plan: PlanItem;
  interval: BillingInterval;
  isCurrent: boolean;
  isSubscribed: boolean;
  isDowngradeBlocked: boolean;
  isLoading: boolean;
  isDisabled: boolean;
  onSelect: (tier: SubscriptionTier) => void;
}

function PlanAction({
  tier,
  isCurrent,
  isSubscribed,
  isDowngradeBlocked,
  isLoading,
  isDisabled,
  onSelect,
}: {
  tier: PlanItem["tier"];
  isCurrent: boolean;
  isSubscribed: boolean;
  isDowngradeBlocked: boolean;
  isLoading: boolean;
  isDisabled: boolean;
  onSelect: (tier: SubscriptionTier) => void;
}) {
  if (isDowngradeBlocked) {
    return (
      <div className="space-y-1.5 text-center">
        <Button
          type="button"
          disabled
          variant="outline"
          className="w-full text-xs opacity-50"
        >
          Cannot Downgrade
        </Button>
        <p className="flex items-center justify-center gap-1 text-[11px] text-amber-600">
          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
          Usage exceeds quota
        </p>
      </div>
    );
  }

  if (isCurrent) {
    return (
      <Button
        type="button"
        disabled
        variant="outline"
        className="w-full text-xs font-medium"
      >
        Active Plan
      </Button>
    );
  }

  if (tier === "free") {
    return (
      <Button
        type="button"
        disabled
        variant="outline"
        className="w-full text-xs"
      >
        Default Plan
      </Button>
    );
  }

  return (
    <Button
      type="button"
      disabled={isDisabled}
      onClick={() => onSelect(tier)}
      className="w-full bg-brand text-xs font-medium text-white shadow-none hover:bg-brand-hover"
    >
      {isLoading && (
        <Loader2
          className="mr-1.5 h-3.5 w-3.5 animate-spin"
          aria-hidden="true"
        />
      )}
      {isSubscribed ? "Change Plan" : "Upgrade"}
    </Button>
  );
}

export function PlanCard({
  plan,
  interval,
  isCurrent,
  isSubscribed,
  isDowngradeBlocked,
  isLoading,
  isDisabled,
  onSelect,
}: PlanCardProps) {
  const price = getPlanPrice(plan, interval);

  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border bg-canvas p-5 shadow-none transition-colors",
        isCurrent ? "border-brand ring-1 ring-brand" : "border-border-default",
      )}
    >
      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-text-primary">
            {plan.name}
          </span>
          {isCurrent && (
            <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-bold text-brand">
              Current
            </span>
          )}
        </div>

        <div className="mt-3">
          <span className="text-2xl font-bold tracking-tight text-text-primary tabular-nums">
            ₹{price.toLocaleString("en-IN")}
          </span>
          <span className="text-xs text-text-muted">
            /{interval === "monthly" ? "mo" : "yr"}
          </span>
        </div>

        <p className="mt-1 text-xs font-medium text-brand">
          {formatBytes(plan.quotaBytes)} total storage
        </p>

        <ul className="mt-5 space-y-2.5 border-t border-border-default pt-4 text-xs text-text-secondary">
          {plan.features.map((feature: string) => (
            <li key={feature} className="flex items-start gap-2">
              <Check
                className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 pt-2">
        <PlanAction
          tier={plan.tier}
          isCurrent={isCurrent}
          isSubscribed={isSubscribed}
          isDowngradeBlocked={isDowngradeBlocked}
          isLoading={isLoading}
          isDisabled={isDisabled}
          onSelect={onSelect}
        />
      </div>
    </div>
  );
}