import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PLANS } from "@/config/plans";
import { useSubscriptionMutations } from "@/hooks/useSubscription";
import type { BillingInterval, SubscriptionTier } from "@/types/api";

const CANCELLABLE_STATUSES = ["active", "paused", "authenticated"];

interface SwitchPlanDialogProps {
  targetTier: SubscriptionTier | null;
  targetInterval: BillingInterval;
  currentStatus: string | null;
  currentTier: SubscriptionTier | null;
  currentInterval: BillingInterval | null;
  onClose: () => void;
}

function getSwitchDialogCopy(
  status: string | null,
  currentPlanLabel: string,
  targetPlanLabel: string,
): { title: string; description: string } {
  if (status === "active" || status === "paused") {
    return {
      title: "Cancel current plan to switch",
      description: `You already have a ${status} ${currentPlanLabel} subscription. Cancel your current plan first, then select ${targetPlanLabel} to start a new subscription.`,
    };
  }

  if (status === "authenticated") {
    return {
      title: "Subscription still confirming",
      description: `Your ${currentPlanLabel} subscription is still confirming. Wait a moment for it to activate, or cancel it before switching to ${targetPlanLabel}.`,
    };
  }

  return {
    title: "Cannot switch plans right now",
    description: `Your ${currentPlanLabel} subscription is currently ${status ?? "in progress"}. Wait for billing to settle before starting ${targetPlanLabel}.`,
  };
}

export function SwitchPlanDialog({
  targetTier,
  targetInterval,
  currentStatus,
  currentTier,
  currentInterval,
  onClose,
}: SwitchPlanDialogProps) {
  const { cancelMutation } = useSubscriptionMutations();

  const canCancelCurrent = Boolean(
    currentStatus && CANCELLABLE_STATUSES.includes(currentStatus),
  );

  const currentPlan = currentTier
    ? PLANS.find((plan) => plan.tier === currentTier)
    : null;
  const targetPlan = targetTier
    ? PLANS.find((plan) => plan.tier === targetTier)
    : null;

  const currentPlanLabel = currentPlan
    ? `${currentPlan.name} (${currentInterval ?? "current"})`
    : "current";
  const targetPlanLabel = targetPlan
    ? `${targetPlan.name} (${targetInterval})`
    : "the new plan";

  const dialogCopy = getSwitchDialogCopy(
    currentStatus,
    currentPlanLabel,
    targetPlanLabel,
  );

  const handleConfirmCancel = () => {
    cancelMutation.mutate(undefined, {
      onSuccess: () => onClose(),
    });
  };

  return (
    <Dialog
      open={targetTier !== null}
      onOpenChange={(open) => {
        if (!open && !cancelMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-md rounded-xl border-border-default bg-canvas shadow-modal">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-text-primary">
            {dialogCopy.title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-5 text-text-secondary">
            {dialogCopy.description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={cancelMutation.isPending}
            onClick={onClose}
            className="h-9 rounded-md border-border-default bg-canvas text-xs font-medium text-text-primary shadow-none hover:bg-subtle"
          >
            {canCancelCurrent ? "Keep current plan" : "Close"}
          </Button>

          {canCancelCurrent && (
            <Button
              type="button"
              disabled={cancelMutation.isPending}
              onClick={handleConfirmCancel}
              className="h-9 rounded-md bg-danger text-xs font-medium text-white shadow-none hover:bg-danger/90"
            >
              {cancelMutation.isPending && (
                <Loader2
                  className="mr-1.5 h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              )}
              Cancel current plan
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}