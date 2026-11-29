import crypto from "node:crypto";
import { CSRF_COOKIE } from "../utils/cookies.js";
import { ForbiddenError } from "../utils/errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function requireCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE];
  const csrfHeader = req.get("x-csrf-token");

  if (!csrfCookie || !csrfHeader) {
    throw new ForbiddenError("Invalid CSRF token");
  }

  const cookieBuf = Buffer.from(csrfCookie, "utf8");
  const headerBuf = Buffer.from(csrfHeader, "utf8");

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    throw new ForbiddenError("Invalid CSRF token");
  }

  next();
}