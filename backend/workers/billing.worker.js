import { Worker, UnrecoverableError } from "bullmq";
import redis from "../config/redis.js";
import { BILLING_QUEUE_NAME } from "../queues/billing.queue.js";
import { instance } from "../controllers/subscription.controller.js";

export const billingWorker = new Worker(
  BILLING_QUEUE_NAME,
  async (job) => {
    if (job.name !== "cancel-subscription") {
      throw new UnrecoverableError(`Unknown job name: ${job.name}`);
    }

    const { subscriptionId } = job.data ?? {};
    if (!subscriptionId) {
      throw new UnrecoverableError("Missing subscriptionId");
    }

    try {
      await instance.subscriptions.cancel(subscriptionId, false);
    } catch (err) {
      const msg = err?.error?.description?.toLowerCase() ?? "";
      if (
        err.statusCode === 400 &&
        (msg.includes("cancelled") ||
          msg.includes("completed") ||
          msg.includes("expired"))
      ) {
        return;
      }
      throw err;
    }
  },
  {
    connection: redis,
    concurrency: 5,
  },
);


billingWorker.on("completed", (job) => {
  console.log("[billingWorker] completed:", job.id, job.data.subscriptionId);
});

billingWorker.on("failed", (job, err) => {
  console.error("[billingWorker] failed:", job?.id, err);
});