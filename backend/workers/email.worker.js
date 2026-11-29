import { Worker, UnrecoverableError } from "bullmq";
import  redis from "../config/redis.js";
import { EMAIL_QUEUE_NAME } from "../queues/email.queue.js";
import { sendOtpEmail } from "../services/email.service.js";

const VALID_TYPES = new Set(["verification", "reset"]);

export const emailWorker = new Worker(
  EMAIL_QUEUE_NAME,
  async (job) => {
    if (job.name !== "send-otp") {
      throw new UnrecoverableError(`Unknown job name: ${job.name}`);
    }

    const { email, otp, type = "verification" } = job.data ?? {};

    if (!email || !otp || !VALID_TYPES.has(type)) {
      throw new UnrecoverableError("Invalid job payload for send-otp");
    }

    await sendOtpEmail({ email, otp, type });
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

