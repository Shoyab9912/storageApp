import crypto from "node:crypto";
import redis from "../config/redis.js";
import { BadRequestError } from "./errors.js";

const RESET_TOKEN_TTL_SECONDS = 15 * 60; 

const hashToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

export async function createResetToken(userId) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const key = `pwd-reset:${hashToken(rawToken)}`;

  await redis.set(key, userId.toString(), "EX", RESET_TOKEN_TTL_SECONDS);
  return rawToken;
}

export async function consumeResetToken(rawToken) {
  const key = `pwd-reset:${hashToken(rawToken)}`;
  const userId = await redis.getdel(key);

  if (!userId) {
    throw new BadRequestError("Invalid or expired password reset link.");
  }

  return userId;
}