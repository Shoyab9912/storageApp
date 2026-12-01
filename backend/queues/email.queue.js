import { Queue } from "bullmq";
import  redis from "../config/redis.js";
import crypto from "node:crypto";


export const EMAIL_QUEUE_NAME = "emailQueue";

export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  },
});


export async function enqueueOtpEmail({ email, otp, type = "verification" }) {
  const idempotencyHash = crypto
    .createHash("sha256")
    .update(`${type}:${email}:${otp}`)
    .digest("hex")
    .slice(0, 24);

  return emailQueue.add(
    "send-otp",
    { email, otp, type },
    { jobId: `otp_${type}_${idempotencyHash}` }
  );
}


export async function enqueueResetPasswordEmail({ email, resetUrl }) {
  const idempotencyHash = crypto
    .createHash("sha256")
    .update(`reset-link:${email}:${resetUrl}`)
    .digest("hex")
    .slice(0, 24);

  return emailQueue.add(
    "send-reset-link",
    { email, resetUrl },
    { jobId: `reset_link_${idempotencyHash}` },
  );
}