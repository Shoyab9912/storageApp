import { ActiveSubscriptionCard } from "@/components/billing/ActiveSubscriptionCard";
import { AvailablePlansSection } from "@/components/billing/AvailablePlansSection";
import { StorageUsageCard } from "@/components/billing/StorageUsageCard";


export function BillingPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 pb-12">
      <div>
        <h1 className="text-[22px] leading-7 font-semibold text-text-primary">
          Billing & Storage
        </h1>
        <p className="mt-1 text-xs text-text-secondary">
          Manage your storage quota, billing interval, and subscription status.
        </p>
      </div>

      <StorageUsageCard />
      <ActiveSubscriptionCard />
      <AvailablePlansSection />
    </div>
  );
}