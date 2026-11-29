import { env } from "../config/env.js";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import asyncHandler from "../utils/asyncHandler.js";
import { BadRequestError } from "../utils/errors.js";
import Subscription from "../models/subscription.model.js";
import User from "../models/user.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { PLAN_BY_RAZORPAY_ID } from "../config/plans.js";
import { WebhookEvent } from "../models/webhookEvent.model.js";

const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;

const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];
  const eventId = req.headers["x-razorpay-event-id"];

  if (!signature || !eventId) {
    throw new BadRequestError("Missing webhook signature or event id.");
  }

  const rawBody = req.body.toString("utf8");

  if (
    !Razorpay.validateWebhookSignature(
      rawBody,
      signature,
      env.RAZORPAY_WEBHOOK_SECRET,
    )
  ) {
    throw new BadRequestError("Invalid webhook signature.");
  }

  const body = JSON.parse(rawBody);
  const event = body.event;
  const entity = body.payload?.subscription?.entity;

  if (!entity) return acknowledge(res);

  let sub = await Subscription.findOne({ subscriptionId: entity.id });

  if (!sub) {
    const { userId, idempotencyKey } = entity.notes ?? {};
    if (userId && idempotencyKey && mongoose.Types.ObjectId.isValid(userId)) {
      sub = await Subscription.findOneAndUpdate(
        { userId, idempotencyKey, subscriptionId: null },
        { $set: { subscriptionId: entity.id } },
        { returnDocument: "after" },
      );
    }
  }

  if (!sub) return acknowledge(res);

  if (await WebhookEvent.exists({ eventId })) return acknowledge(res);

  try {
    await mongoose.connection.transaction(async (session) => {
      await WebhookEvent.create(
        [{ eventId, eventType: event, subscriptionId: entity.id }],
        { session },
      );

      const currentSub = await Subscription.findById(sub._id).session(session);
      if (!currentSub) return;

      const ignorable =
        (event === "subscription.authenticated" &&
          [
            "active",
            "paused",
            "halted",
            "cancelled",
            "completed",
            "expired",
          ].includes(currentSub.status)) ||
        (["cancelled", "completed", "expired"].includes(currentSub.status) &&
          !["subscription.cancelled", "subscription.completed"].includes(
            event,
          ));

      if (ignorable) return;

      let update;
      let quotaPlanId = null;

      switch (event) {
        case "subscription.authenticated":
          update = { status: "authenticated" };
          break;
        case "subscription.activated":
          update = { status: "active" };
          quotaPlanId = entity.plan_id;
          break;
        case "subscription.charged":
          update = { status: "active", lastChargedAt: new Date() };
          quotaPlanId = entity.plan_id;
          break;
        case "subscription.updated":
          update = { planId: entity.plan_id };
          quotaPlanId = entity.plan_id;
          break;
        case "subscription.pending":
          update = { status: "pending" };
          break;
        case "subscription.halted":
          update = { status: "halted" };
          break;
        case "subscription.paused":
          update = { status: "paused", pausedAt: new Date() };
          break;
        case "subscription.resumed":
          update = { status: "active", resumedAt: new Date(), pausedAt: null };
          break;
        case "subscription.cancelled":
          update = {
            status: "cancelled",
            cancelledAt: new Date(),
            gracePeriodEndsAt: new Date(Date.now() + GRACE_PERIOD_MS),
          };
          break;
        case "subscription.completed":
          update = {
            status: "completed",
            gracePeriodEndsAt: new Date(Date.now() + GRACE_PERIOD_MS),
          };
          break;
        default:
          return;
      }

      await Subscription.updateOne(
        { _id: currentSub._id },
        { $set: update },
        { session, runValidators: true },
      );

      if (quotaPlanId) {
        await updateUserStorageQuota(currentSub.userId, quotaPlanId, session);
      }
    });
  } catch (error) {
    if (error.code === 11000) return acknowledge(res);
    throw error;
  }

  return acknowledge(res);
});

const updateUserStorageQuota = async (userId, razorpayPlanId, session) => {
  const plan = PLAN_BY_RAZORPAY_ID[razorpayPlanId];

  if (!plan) {
    throw new BadRequestError(
      `Invalid plan for Razorpay ID: ${razorpayPlanId}`,
    );
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { maxStorageInBytes: plan.storageQuotaBytes } },
    { runValidators: true, session },
  );

  if (!user) {
    throw new BadRequestError("User not found.");
  }
};

const acknowledge = (res) => {
  return res.status(200).json(
    new ApiResponse(200, "received", {
      received: true,
    }),
  );
};

export { handleRazorpayWebhook };
