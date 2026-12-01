import { env } from "../config/env.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import Subscription from "../models/subscription.model.js";
import razorpay from "razorpay";
import { PLANS, PLAN_BY_RAZORPAY_ID } from "../config/plans.js";
import {
  BadRequestError,
  NotFoundError,
  ConflictError,
} from "../utils/errors.js";
import Directory from "../models/directory.model.js";
import { checkWriteAccess } from "../middlewares/subscription.middleware.js";

export const instance = new razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

const BLOCKING = ["active", "authenticated", "pending", "paused", "halted"];
const IDEMPOTENT_SUCCESS_STATES = [
  "created", "authenticated", "active", "pending", "paused", "halted",
];
const RESET = {
  pausedAt: null, resumedAt: null, cancelledAt: null,
  gracePeriodEndsAt: null, lastChargedAt: null,
};

const handleIdempotentReplay = (doc, plan, res) => {
  if (doc.planId !== plan.razorpayPlanId) {
    throw new ConflictError("Idempotency-Key cannot be reused with a different plan.");
  }
  if (IDEMPOTENT_SUCCESS_STATES.includes(doc.status) && doc.subscriptionId) {
    return res.status(200).json(
      new ApiResponse(200, "Subscription already created.", { subscriptionId: doc.subscriptionId }),
    );
  }
  if (doc.status === "creating") {
    throw new ConflictError("Subscription creation with this key is already in progress.");
  }
  return null;
};

const createSubscription = asyncHandler(async (req, res) => {
  const { tier, interval } = req.body;
  const idempotencyKey = req.get("Idempotency-Key")?.trim();
  if (!idempotencyKey) throw new BadRequestError("Idempotency-Key is required.");

  const plan = PLANS[`${tier}_${interval}`];
  if (!plan) throw new BadRequestError("Invalid plan selected.");

  const userId = req.user._id;
  const attemptId = crypto.randomUUID();

  // The read only picks the response. It never authorizes proceeding.
  const existing = await Subscription.findOne({ userId });

  if (existing) {
    if (existing.idempotencyKey === idempotencyKey) {
      const replay = handleIdempotentReplay(existing, plan, res);
      if (replay) return replay;
    }

    if (existing.status === "created" && existing.subscriptionId) {
      if (existing.planId !== plan.razorpayPlanId) {
        throw new ConflictError("A checkout for a different plan is already in progress.");
      }
      return res.status(200).json(
        new ApiResponse(200, "Resume checkout.", {
          subscriptionId: existing.subscriptionId,
          resumeCheckout: true,
        }),
      );
    }

    if (BLOCKING.includes(existing.status)) {
      throw new BadRequestError("You already have an existing subscription.");
    }

    const claimed = await Subscription.findOneAndUpdate(
      {
        _id: existing._id,
        $or: [
          { status: { $nin: [...BLOCKING, "creating", "created"] } },
          { status: "creating", idempotencyKey: { $ne: idempotencyKey } }, 
        ],
      },
      {
        $set: {
          status: "creating",
          attemptId,
          planId: plan.razorpayPlanId,
          idempotencyKey,
          subscriptionId: null,
          ...RESET,
        },
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!claimed) {
      throw new ConflictError("Another subscription operation is already in progress.");
    }
  } else {
    try {
      await Subscription.create({
        userId,
        planId: plan.razorpayPlanId,
        status: "creating",
        idempotencyKey,
        subscriptionId: null,
        attemptId,
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      throw new ConflictError("Subscription creation is already in progress.");
    }
  }

  let rp;
  try {
    rp = await instance.subscriptions.create({
      plan_id: plan.razorpayPlanId,
      total_count: plan.totalCount,
      notes: { userId: userId.toString(), idempotencyKey, tier, interval },
    });
  } catch (err) {
    await Subscription.updateOne(
      { userId, attemptId, status: "creating" },
      { $set: { status: "failed" }, $unset: { attemptId: 1 } },
    );
    console.error("Razorpay subscription creation failed:", err);
    throw err;
  }

  // Fence: only the attempt that still owns the claim can finish it
  const result = await Subscription.updateOne(
    { userId, attemptId, status: "creating" },
    {
      $set: { subscriptionId: rp.id, planId: plan.razorpayPlanId, status: "created" },
      $unset: { attemptId: 1 },
    },
    { runValidators: true },
  );
  if (result.matchedCount === 0) {
    throw new ConflictError("Subscription creation conflicted. Please retry.");
  }

  return res.status(201).json(
    new ApiResponse(201, "Subscription created successfully.", { subscriptionId: rp.id }),
  );
});



const getSubscription = asyncHandler(async (req, res) => {
  const sub = req.subscription;
  const { allowed, reason } = checkWriteAccess(sub);
  if (!sub) {
    return res.status(200).json(
      new ApiResponse(200, "Subscription fetched", {
        subscription: null,
        canWrite: allowed,
        writeBlockedReason: reason ?? null,
      }),
    );
  }

  const planKey = Object.keys(PLANS).find(
    (key) => PLANS[key].razorpayPlanId === sub.planId,
  );

  const [tier = null, interval = null] = planKey ? planKey.split("_") : [];

  return res.status(200).json(
    new ApiResponse(200, "Subscription fetched", {
      subscription: {
        tier,
        interval,
        status: sub.status,
        pausedAt: sub.pausedAt,
        gracePeriodEndsAt: sub.gracePeriodEndsAt,
        cancelledAt: sub.cancelledAt,
        lastChargedAt: sub.lastChargedAt,
      },
      canWrite: allowed,
      writeBlockedReason: reason ?? null,
    }),
  );
});

const callRazorpay = async (fn, fallbackMessage) => {
  try {
    return await fn();
  } catch (err) {
    if (err.statusCode === 400) {
      throw new BadRequestError(err.error?.description || fallbackMessage);
    }
    throw err;
  }
};

const pauseSubscription = asyncHandler(async (req, res) => {
  const response = await callRazorpay(
    () => instance.subscriptions.pause(req.subscription.subscriptionId, { pause_at: "now" }),
    "Subscription cannot be paused in its current state.",
  );
  return res.status(200).json(
    new ApiResponse(200, "Pause request submitted successfully.", response),
  );
});

const resumeSubscription = asyncHandler(async (req, res) => {
  const response = await callRazorpay(
    () => instance.subscriptions.resume(req.subscription.subscriptionId, { resume_at: "now" }),
    "Subscription cannot be resumed in its current state.",
  );
  return res.status(200).json(
    new ApiResponse(200, "Resume request submitted successfully.", response),
  );
});

const cancelSubscription = asyncHandler(async (req, res) => {
  const response = await callRazorpay(
    () =>
      instance.subscriptions.cancel(req.subscription.subscriptionId, {
        cancel_at_cycle_end: req.subscription.status === "active",
      }),
    "Subscription cannot be cancelled in its current state.",
  );
  return res.status(200).json(
    new ApiResponse(200, "Cancel request submitted successfully.", response),
  );
});

const changePlan = asyncHandler(async (req, res) => {
  const { tier, interval } = req.body;

  const newPlan = PLANS[`${tier}_${interval}`];
  if (!newPlan) throw new BadRequestError("Invalid plan selected.");

  const subscription = req.subscription;

  if (subscription.planId === newPlan.razorpayPlanId) {
    throw new BadRequestError("You are already on this plan.");
  }

  const currentPlan = PLAN_BY_RAZORPAY_ID[subscription.planId];
  if (!currentPlan) {
    throw new BadRequestError("Current subscription plan is invalid.");
  }

  if (newPlan.storageQuotaBytes < currentPlan.storageQuotaBytes) {
    const rootDirectory = await Directory.findById(req.user.rootDirId)
      .select("size binSize")
      .lean();

    if (!rootDirectory) throw new NotFoundError("Root directory not found.");

    const totalUsed = (rootDirectory.size || 0) + (rootDirectory.binSize || 0);
    if (totalUsed > newPlan.storageQuotaBytes) {
      throw new BadRequestError(
        "You cannot downgrade to this plan because your current storage usage (including bin) exceeds the new plan's quota.",
      );
    }
  }

  await callRazorpay(
    () =>
      instance.subscriptions.update(subscription.subscriptionId, {
        plan_id: newPlan.razorpayPlanId,
        schedule_change_at: "now",
      }),
    "This subscription cannot be changed. Please cancel your current subscription and create a new one.",
  );

  return res.status(200).json(
    new ApiResponse(200, "Plan change requested.", {
      subscriptionId: subscription.subscriptionId,
    }),
  );
});

export {
  createSubscription,
  getSubscription,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
  changePlan,
};
