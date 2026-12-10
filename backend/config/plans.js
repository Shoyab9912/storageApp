import { env } from "./env.js";

const GB = 1024 ** 3;

export const PLANS = {
  basic_monthly:   { razorpayPlanId: env.RZP_BASIC_MONTHLY,   totalCount: 12, storageQuotaBytes: 20 * GB },
  basic_yearly:    { razorpayPlanId: env.RZP_BASIC_YEARLY,    totalCount: 5,  storageQuotaBytes: 20 * GB },
  pro_monthly:     { razorpayPlanId: env.RZP_PRO_MONTHLY,     totalCount: 12, storageQuotaBytes: 30 * GB },
  pro_yearly:      { razorpayPlanId: env.RZP_PRO_YEARLY,      totalCount: 5,  storageQuotaBytes: 30 * GB },
  premium_monthly: { razorpayPlanId: env.RZP_PREMIUM_MONTHLY, totalCount: 12, storageQuotaBytes: 50 * GB },
  premium_yearly:  { razorpayPlanId: env.RZP_PREMIUM_YEARLY,  totalCount: 5,  storageQuotaBytes: 50 * GB },
};

export const PLAN_BY_RAZORPAY_ID = Object.fromEntries(
  Object.values(PLANS).map((plan) => [plan.razorpayPlanId, plan])
);

export const FREE_STORAGE_BYTES = 3 * GB;