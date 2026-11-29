import Subscription from "../models/subscription.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  NotFoundError,
  ForbiddenError,
  BadRequestError,
} from "../utils/errors.js";

const loadSubscription = asyncHandler(async (req, res, next) => {
  req.subscription = await Subscription.findOne({
    userId: req.user._id,
  });

  next();
});

const checkWriteAccess = (subscription, now = new Date()) => {
  if (!subscription) return { allowed: true };

  switch (subscription.status) {
    case "creating":
    case "created":
    case "failed":
    case "authenticated":
    case "active":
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

    case "paused":
      return {
        allowed: false,
        reason: "Subscription is paused. Write operations are disabled.",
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

const writeAccess = asyncHandler(async (req, res, next) => {
  const result = checkWriteAccess(req.subscription);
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
};
