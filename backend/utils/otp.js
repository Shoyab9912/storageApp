import crypto from "node:crypto";
import redis from "../config/redis.js";
import { BadRequestError } from "./errors.js";
import { ApiError } from "./ApiError.js";

const OTP_TTL_SECONDS = 600;
const RESEND_COOLDOWN_SECONDS = 60;
const COOLDOWN_TTL_THRESHOLD = OTP_TTL_SECONDS - RESEND_COOLDOWN_SECONDS;

const normalizeEmail = (email) => email.trim().toLowerCase();

const hashEmail = (email) =>
  crypto.createHash("sha256").update(normalizeEmail(email)).digest("hex");

const getOtpKey = (email) => `otp:${hashEmail(email)}`;

const hashOtp = (email, otp) =>
  crypto
    .createHash("sha256")
    .update(`${normalizeEmail(email)}:${otp}`)
    .digest("hex");

export const createOtp = async (email) => {
  const key = getOtpKey(email);

  const remainingTtl = await redis.ttl(key);

  if (remainingTtl > COOLDOWN_TTL_THRESHOLD) {
    const waitSeconds = remainingTtl - COOLDOWN_TTL_THRESHOLD;
    throw new ApiError(
      429,
      `Please wait ${waitSeconds}s before requesting another code.`,
    );
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashed = hashOtp(email, otp);

  await redis.set(key, hashed, "EX", OTP_TTL_SECONDS);
  return otp;
};

export const verifyOtp = async (email, candidateOtp) => {
  const key = getOtpKey(email);
  const storedHash = await redis.get(key);

  if (!storedHash) {
    throw new BadRequestError("Invalid or expired verification code.");
  }

  const candidateHash = hashOtp(email, candidateOtp);
  const storedBuf = Buffer.from(storedHash, "hex");
  const candidateBuf = Buffer.from(candidateHash, "hex");

  const isMatch =
    storedBuf.length === candidateBuf.length &&
    crypto.timingSafeEqual(storedBuf, candidateBuf);

  if (!isMatch) {
    throw new BadRequestError("Invalid or expired verification code.");
  }
};

export const clearOtp = async (email) => {
  await redis.unlink(getOtpKey(email));
};
