import { Worker, UnrecoverableError } from "bullmq";
import  redis from "../config/redis.js";
import { EMAIL_QUEUE_NAME } from "../queues/email.queue.js";
import { sendOtpEmail,sendResetPasswordEmail } from "../services/email.service.js";


export const emailWorker = new Worker(
  EMAIL_QUEUE_NAME,
  async (job) => {
  if (job.name === "send-otp") {
      const { email, otp } = job.data ?? {};
      if (!email || !otp) {
        throw new UnrecoverableError("Invalid job payload for send-otp");
      }
      await sendOtpEmail({ email, otp });
      return;
    }

    if (job.name === "send-reset-link") {
      const { email, resetUrl } = job.data ?? {};
      if (!email || !resetUrl) {
        throw new UnrecoverableError("Invalid job payload for send-reset-link");
      }
      await sendResetPasswordEmail({ email, resetUrl });
      return;
    }

    throw new UnrecoverableError(`Unknown job name: ${job.name}`);
  },
  {
    connection: redis,
    concurrency: 5,
  }
);


emailWorker.on("completed", (job) => {
  console.log("[emailWorker] completed:",job);
});

emailWorker.on("failed", (job, err) => {
  console.error("[email] failed:", job?.id, err);
});