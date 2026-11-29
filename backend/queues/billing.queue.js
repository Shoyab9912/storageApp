import { Queue } from "bullmq";
import  redis  from "../config/redis.js";

export const BILLING_QUEUE_NAME = "billingQueue";

export const billingQueue = new Queue(BILLING_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  },
});

export async function enqueueCancelSubscription({ userId, subscriptionId }) {
  return billingQueue.add(
    "cancel-subscription",
    { userId, subscriptionId },
    { jobId: `cancel_sub_${subscriptionId}` },
  );
}