import { FREE_STORAGE_BYTES } from "../config/plans.js";
import Directory from "../models/directory.model.js";
import Subscription from "../models/subscription.model.js";
import User from "../models/user.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors.js";

const loadSubscription = asyncHandler(async (req, res, next) => {
  req.subscription = await Subscription.findOne({
    userId: req.user._id,
  });

  next();
});

const checkWriteAccess = (subscription, storage = null, now = new Date()) => {
  if (!subscription) return { allowed: true };

  switch (subscription.status) {
    case "creating":
    case "created":
    case "failed":
    case "authenticated":
    case "active":
      return { allowed: true };

    case "paused":
      if (storage && storage.usedStorageInBytes >= storage.maxStorageInBytes) {
        return {
          allowed: false,
          reason:
            "Subscription is paused and free storage limit is reached. Resume your plan or free up space.",
        };
      }
      return { allowed: true };

    case "pending":
    case "halted":
      if (
        subscription.gracePeriodEndsAt &&
        subscription.gracePeriodEndsAt > now
      ) {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason:
          "Subscription payment failed and is halted. Write operations are disabled.",
      };

    case "cancelled":
    case "completed":
      if (
        subscription.gracePeriodEndsAt &&
        subscription.gracePeriodEndsAt > now
      ) {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason:
          subscription.status === "completed"
            ? "Subscription has completed. Please renew your plan."
            : "Subscription grace period has expired.",
      };

    case "expired":
      return {
        allowed: false,
        reason: "Subscription has expired. Please renew your plan.",
      };

    default:
      return {
        allowed: false,
        reason: "Write operations are not allowed for this subscription.",
      };
  }
};

const resolveWriteAccess = async (subscription, user, now = new Date()) => {
  if (subscription?.status !== "paused" || !user?.rootDirId) {
    return checkWriteAccess(subscription, null, now);
  }

  const [rootDir, userDoc] = await Promise.all([
    Directory.findById(user.rootDirId).select("size binSize").lean(),
    User.findById(user._id).select("maxStorageInBytes").lean(),
  ]);

  const usedStorageInBytes = (rootDir?.size ?? 0) + (rootDir?.binSize ?? 0);
  const maxStorageInBytes =
    typeof userDoc?.maxStorageInBytes === "number"
      ? userDoc.maxStorageInBytes
      : FREE_STORAGE_BYTES;

  return checkWriteAccess(
    subscription,
    { usedStorageInBytes, maxStorageInBytes },
    now,
  );
};

const writeAccess = asyncHandler(async (req, res, next) => {
  const result = await resolveWriteAccess(req.subscription, req.user);
  if (!result.allowed) throw new ForbiddenError(result.reason);
  next();
});

const checkSubscriptionStatus = (...allowedStatuses) =>
  asyncHandler(async (req, res, next) => {
    const subscription = req.subscription;

    if (!subscription) {
      throw new NotFoundError("No active subscription found.");
    }

    if (!subscription.subscriptionId) {
      throw new BadRequestError(
        "Subscription has not been initialized with Razorpay yet.",
      );
    }

    if (!allowedStatuses.includes(subscription.status)) {
      throw new BadRequestError(`Subscription is ${subscription.status}.`);
    }

    next();
  });

export {
  loadSubscription,
  writeAccess,
  checkSubscriptionStatus,
  checkWriteAccess,
  resolveWriteAccess,
};