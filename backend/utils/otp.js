import crypto from "node:crypto";
import redis from "../config/redis.js";
import { BadRequestError } from "./errors.js";

const OTP_TTL_SECONDS = 600; 

const normalizeEmail = (email) => email.trim().toLowerCase();

const getOtpKey = (email) => {
  const emailHash = crypto
    .createHash("sha256")
    .update(normalizeEmail(email))
    .digest("hex");

  return `otp:${emailHash}`;
};

const hashOtp = (email, otp) => {
  return crypto
    .createHash("sha256")
    .update(`${normalizeEmail(email)}:${otp}`)
    .digest("hex");
};

export const createOtp = async (email) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashed = hashOtp(email, otp);

  await redis.set(getOtpKey(email), hashed, "EX", OTP_TTL_SECONDS);
  return otp;
};

export const verifyOtp = async (email, candidateOtp) => {
  const storedHash = await redis.get(getOtpKey(email));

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