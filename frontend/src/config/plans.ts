import type { BillingInterval, SubscriptionTier } from "@/types/api";

export type PlanTierOption = SubscriptionTier | "free";

export interface PlanItem {
  tier: PlanTierOption;
  name: string;
  quotaBytes: number;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
}

const GB = 1024 ** 3;
export const FREE_QUOTA_BYTES = 3 * GB;

export const PLANS: PlanItem[] = [
  {
    tier: "free",
    name: "Free",
    quotaBytes: FREE_QUOTA_BYTES,
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: [
      "3 GB personal storage",
      "Instant file previews & downloads",
      "30-day Bin recovery",
    ],
  },
  {
    tier: "basic",
    name: "Basic",
    quotaBytes: 20 * GB,
    monthlyPrice: 399,
    yearlyPrice: 2999,
    features: [
      "20 GB cloud storage",
      "Share files & folders via email",
      "Expiring public share links",
      "30-day Bin recovery",
    ],
  },
  {
    tier: "pro",
    name: "Pro",
    quotaBytes: 30 * GB,
    monthlyPrice: 599,
    yearlyPrice: 3999,
    features: [
      "30 GB cloud storage",
      "Viewer & editor collaboration roles",
      "Nested folder link sharing",
      "Multi-file parallel uploads",
    ],
  },
  {
    tier: "premium",
    name: "Premium",
    quotaBytes: 50 * GB,
    monthlyPrice: 799,
    yearlyPrice: 5999,
    features: [
      "50 GB maximum storage",
      "Full workspace sharing & access control",
      "Instant plan switching & pause/resume",
      "Priority support",
    ],
  },
];

export function getPlanPrice(plan: PlanItem, interval: BillingInterval): number {
  return interval === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
}