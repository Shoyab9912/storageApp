import crypto from "node:crypto";
import { env } from "../config/env.js";

export const SESSION_COOKIE = "sessionId";
export const CSRF_COOKIE = "csrfToken";

const SEVEN_DAYS_MS = 1000 * 60 * 60 * 24 * 7;
const isProd = env.NODE_ENV === "production";

export const SESSION_COOKIE_OPTIONS = {
  signed: true,
  httpOnly: true,
  sameSite: isProd ? "none" : "lax",
  secure: isProd,
  path: "/",
};

export const CSRF_COOKIE_OPTIONS = {
  httpOnly: false,
  sameSite: isProd ? "none" : "lax",
  secure: isProd,
  path: "/",
};

export function setAuthCookies(res, sessionToken) {
  const csrfToken = crypto.randomBytes(32).toString("hex");

  res.cookie(SESSION_COOKIE, sessionToken, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: SEVEN_DAYS_MS,
  });

  res.cookie(CSRF_COOKIE, csrfToken, {
    ...CSRF_COOKIE_OPTIONS,
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
  res.clearCookie(CSRF_COOKIE, CSRF_COOKIE_OPTIONS);
}