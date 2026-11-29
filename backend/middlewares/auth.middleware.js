import asyncHandler from "../utils/asyncHandler.js";
import {
  ForbiddenError,
  UnauthorizedError,
  BadRequestError,
} from "../utils/errors.js";
import redis from "../config/redis.js";
import { sessKey, sha
 } from "../utils/session.js";

export const checkAuth = asyncHandler(async (req, res, next) => {
  const token = req.signedCookies?.sessionId;

  if (!token) {
    throw new UnauthorizedError("Unauthorized access");
  }
  
  
  const raw = await redis.get(sessKey(sha(token)));

  if (!raw) {
    throw new UnauthorizedError("Unauthorized access");
  }

  req.user = JSON.parse(raw);
  next();
});

export function checkRole(...allowedRoles) {
  return async function (req,_,next) {
    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError(
        "You don't have permission to access this resource",
      );
    }
    next();
  };
}
