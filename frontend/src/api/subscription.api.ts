import { api } from "@/api/client.api";
import type {
  ApiResponse,
  BillingInterval,
  CreateSubscriptionResponse,
  SubscriptionInfo,
  SubscriptionPlanPayload,
  SubscriptionTier,
} from "@/types/api";

export interface SubscriptionStatusResponse {
  subscription:
    | (SubscriptionInfo & {
        tier: SubscriptionTier | null;
        interval: BillingInterval | null;
      })
    | null;
  canWrite: boolean;
  writeBlockedReason: string | null;
}

export const subscriptionApi = {
  getSubscription: (signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<SubscriptionStatusResponse>>(
      "/subscriptions",
      { signal },
    ),

  createSubscription: (
    payload: SubscriptionPlanPayload,
    idempotencyKey: string,
  ) =>
    api.post<unknown, ApiResponse<CreateSubscriptionResponse>>(
      "/subscriptions",
      payload,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      },
    ),

  pauseSubscription: () =>
    api.post<unknown, ApiResponse<unknown>>("/subscriptions/pause"),

  resumeSubscription: () =>
    api.post<unknown, ApiResponse<unknown>>("/subscriptions/resume"),

  cancelSubscription: () =>
    api.post<unknown, ApiResponse<unknown>>("/subscriptions/cancel"),

  changePlan: (payload: SubscriptionPlanPayload) =>
    api.patch<unknown, ApiResponse<{ subscriptionId: string }>>(
      "/subscriptions/change-plan",
      payload,
    ),
};