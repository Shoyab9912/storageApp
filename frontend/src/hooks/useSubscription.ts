import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useRef } from "react";
import { toast } from "sonner";
import {
  subscriptionApi,
  type SubscriptionStatusResponse,
} from "@/api/subscription.api";
import { FREE_QUOTA_BYTES, PLANS } from "@/config/plans";
import { AUTH_QUERY_KEY } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/queryClient";
import type {
  SubscriptionPlanPayload,
  SubscriptionTier,
  UserProfile,
} from "@/types/api";

const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;
const SUBSCRIPTION_STALE_TIME = 1000 * 60 * 30;
const SUBSCRIPTION_GC_TIME = 1000 * 60 * 45;

export const subscriptionKeys = {
  current: () => ["subscription"] as const,
};

interface OptimisticContext {
  previousSub?: SubscriptionStatusResponse;
  previousMe?: UserProfile;
}

function getQuotaBytesForTier(
  tier: SubscriptionTier | null | undefined,
): number | null {
  if (!tier) return null;
  return PLANS.find((plan) => plan.tier === tier)?.quotaBytes ?? null;
}

async function applyOptimisticSubscription(
  queryClient: QueryClient,
  updater: (
    prev: SubscriptionStatusResponse,
    me: UserProfile | undefined,
  ) => {
    subscriptionData: SubscriptionStatusResponse;
    nextMaxStorageInBytes?: number | null;
  },
): Promise<OptimisticContext> {
  await Promise.all([
    queryClient.cancelQueries({ queryKey: subscriptionKeys.current() }),
    queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEY }),
  ]);

  const previousSub = queryClient.getQueryData<SubscriptionStatusResponse>(
    subscriptionKeys.current(),
  );
  const previousMe = queryClient.getQueryData<UserProfile>(AUTH_QUERY_KEY);

  if (previousSub) {
    const { subscriptionData, nextMaxStorageInBytes } = updater(
      previousSub,
      previousMe,
    );

    queryClient.setQueryData<SubscriptionStatusResponse>(
      subscriptionKeys.current(),
      subscriptionData,
    );

    if (previousMe && typeof nextMaxStorageInBytes === "number") {
      queryClient.setQueryData<UserProfile>(AUTH_QUERY_KEY, {
        ...previousMe,
        maxStorageInBytes: nextMaxStorageInBytes,
      });
    }
  }

  return { previousSub, previousMe };
}

function rollbackSubscription(
  queryClient: QueryClient,
  context?: OptimisticContext,
) {
  if (context?.previousSub) {
    queryClient.setQueryData<SubscriptionStatusResponse>(
      subscriptionKeys.current(),
      context.previousSub,
    );
  }

  if (context?.previousMe) {
    queryClient.setQueryData<UserProfile>(AUTH_QUERY_KEY, context.previousMe);
  }
}

function resyncOn400(queryClient: QueryClient, err: unknown) {
  if (isAxiosError(err) && err.response?.status === 400) {
    void queryClient.invalidateQueries({
      queryKey: subscriptionKeys.current(),
    });
    void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
  }
}

export function useSubscription<TData = SubscriptionStatusResponse>(
  select?: (data: SubscriptionStatusResponse) => TData,
) {
  return useQuery({
    queryKey: subscriptionKeys.current(),
    queryFn: async ({ signal }) => {
      const res = await subscriptionApi.getSubscription(signal);
      return res.data;
    },
    staleTime: SUBSCRIPTION_STALE_TIME,
    gcTime: SUBSCRIPTION_GC_TIME,
    select,
  });
}

export function useCreateSubscription() {
  const queryClient = useQueryClient();
  const keyRef = useRef<string>(crypto.randomUUID());
  const planSignatureRef = useRef<string>("");

  const resetIdempotencyKey = () => {
    keyRef.current = crypto.randomUUID();
  };

  const mutation = useMutation({
    meta: { silentError: true },
    mutationFn: async (payload: SubscriptionPlanPayload) => {
      const nextSignature = `${payload.tier}_${payload.interval}`;
      if (
        planSignatureRef.current &&
        planSignatureRef.current !== nextSignature
      ) {
        keyRef.current = crypto.randomUUID();
      }
      planSignatureRef.current = nextSignature;

      const res = await subscriptionApi.createSubscription(
        payload,
        keyRef.current,
      );
      return res.data;
    },
    onSuccess: () => {
      resetIdempotencyKey();
      void queryClient.invalidateQueries({
        queryKey: subscriptionKeys.current(),
      });
    },
    onError: (error: unknown) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        resetIdempotencyKey();
      }
      toast.error(getApiErrorMessage(error, "Could not create subscription"));
    },
  });

  return {
    ...mutation,
    resetIdempotencyKey,
  };
}

export function useSubscriptionMutations() {
  const queryClient = useQueryClient();

  const pauseMutation = useMutation({
    meta: { silentError: true },
    mutationFn: () => subscriptionApi.pauseSubscription(),
    onMutate: () =>
      applyOptimisticSubscription(queryClient, (prev, me) => {
        if (!prev.subscription) return { subscriptionData: prev };

        const isOverFreeQuota = Boolean(
          me && me.usedStorageInBytes >= FREE_QUOTA_BYTES,
        );

        return {
          nextMaxStorageInBytes: FREE_QUOTA_BYTES,
          subscriptionData: {
            ...prev,
            canWrite: !isOverFreeQuota,
            writeBlockedReason: isOverFreeQuota
              ? "Subscription is paused and free storage limit is reached. Resume your plan or free up space."
              : null,
            subscription: {
              ...prev.subscription,
              status: "paused",
              pausedAt: new Date().toISOString(),
            },
          },
        };
      }),
    onSuccess: () => {
      toast.success("Subscription paused");
    },
    onError: (err: unknown, _vars, context) => {
      rollbackSubscription(queryClient, context);
      resyncOn400(queryClient, err);
      toast.error(getApiErrorMessage(err, "Failed to pause subscription"));
    },
  });

  const resumeMutation = useMutation({
    meta: { silentError: true },
    mutationFn: () => subscriptionApi.resumeSubscription(),
    onMutate: () =>
      applyOptimisticSubscription(queryClient, (prev) => {
        if (!prev.subscription) return { subscriptionData: prev };

        return {
          nextMaxStorageInBytes: getQuotaBytesForTier(prev.subscription.tier),
          subscriptionData: {
            ...prev,
            canWrite: true,
            writeBlockedReason: null,
            subscription: {
              ...prev.subscription,
              status: "active",
              pausedAt: null,
            },
          },
        };
      }),
    onSuccess: () => {
      toast.success("Subscription resumed");
    },
    onError: (err: unknown, _vars, context) => {
      rollbackSubscription(queryClient, context);
      resyncOn400(queryClient, err);
      toast.error(getApiErrorMessage(err, "Failed to resume subscription"));
    },
  });

  const cancelMutation = useMutation({
    meta: { silentError: true },
    mutationFn: () => subscriptionApi.cancelSubscription(),
    onMutate: () =>
      applyOptimisticSubscription(queryClient, (prev) => {
        if (!prev.subscription) return { subscriptionData: prev };

        return {
          subscriptionData: {
            ...prev,
            subscription: {
              ...prev.subscription,
              status: "cancelled",
              pausedAt: null,
              cancelledAt: new Date().toISOString(),
              gracePeriodEndsAt: new Date(
                Date.now() + GRACE_PERIOD_MS,
              ).toISOString(),
            },
          },
        };
      }),
    onSuccess: () => {
      toast.success("Subscription cancelled");
    },
    onError: (err: unknown, _vars, context) => {
      rollbackSubscription(queryClient, context);
      resyncOn400(queryClient, err);
      toast.error(getApiErrorMessage(err, "Failed to cancel subscription"));
    },
  });

  const changePlanMutation = useMutation({
    meta: { silentError: true },
    mutationFn: (payload: SubscriptionPlanPayload) =>
      subscriptionApi.changePlan(payload),
    onSuccess: () => {
      toast.success("Plan change requested");
      void queryClient.invalidateQueries({
        queryKey: subscriptionKeys.current(),
      });
      void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
    onError: (err: unknown) => {
      resyncOn400(queryClient, err);
      toast.error(getApiErrorMessage(err, "Failed to change plan"));
    },
  });

  return {
    pauseMutation,
    resumeMutation,
    cancelMutation,
    changePlanMutation,
  };
}