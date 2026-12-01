import "dotenv/config";
import { z } from "zod";

const nonEmpty = z.string().trim().min(1, "is required");
const normalizedUrl = z.url().transform((u) => u.replace(/\/+$/, ""));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGO_URI: z
    .string()
    .regex(
      /^mongodb(\+srv)?:\/\/.+/,
      "must start with mongodb:// or mongodb+srv://",
    ),
  REDIS_URL: z
    .string()
    .regex(/^rediss?:\/\/.+/, "must start with redis:// or rediss://"),
  CLIENT_URL: normalizedUrl,
  BASE_URL: normalizedUrl,
  COOKIE_SECRET: z.string().min(16, "must be at least 16 characters"),
  GMAIL_USER: z.email(),
  GMAIL_PASS: nonEmpty,
  CLIENT_ID: z.string().endsWith(".apps.googleusercontent.com").min(30),
  GIT_CLIENT_ID: nonEmpty,
  GIT_SECRET: nonEmpty,
  RAZORPAY_WEBHOOK_SECRET: nonEmpty,
  RAZORPAY_KEY_ID: z
    .string()
    .regex(
      /^rzp_(test|live)_.+/,
      "must look like rzp_test_xxx or rzp_live_xxx",
    ),
  RAZORPAY_KEY_SECRET: nonEmpty,
  RZP_BASIC_MONTHLY: nonEmpty,
  RZP_PRO_MONTHLY: nonEmpty,
  RZP_PREMIUM_MONTHLY: nonEmpty,
  RZP_BASIC_YEARLY: nonEmpty,
  RZP_PRO_YEARLY: nonEmpty,
  RZP_PREMIUM_YEARLY: nonEmpty,

  AWS_BUCKET_NAME: nonEmpty,
  AWS_REGION: z
    .string()
    .regex(/^[a-z]{2}-[a-z]+-\d$/, "must look like ap-south-1"),
  AWS_ACCESS_KEY_ID: nonEmpty,
  AWS_SECRET_ACCESS_KEY: nonEmpty,
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("❌ Invalid environment configuration:");
  for (const issue of result.error.issues) {
    console.error(`  - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(result.data);
