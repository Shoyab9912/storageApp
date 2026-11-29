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
  "created",
  "authenticated",
  "active",
  "pending",
  "paused",
  "halted",
];

const RESET = {
  pausedAt: null,
  resumedAt: null,
  cancelledAt: null,
  gracePeriodEndsAt: null,
  lastChargedAt: null,
};

const LEASE_MS = 60000;

const handleIdempotentReplay = (doc, plan, now, res) => {
  if (doc.planId !== plan.razorpayPlanId) {
    throw new ConflictError(
      "Idempotency-Key cannot be reused with a different plan.",
    );
  }

  if (IDEMPOTENT_SUCCESS_STATES.includes(doc.status) && doc.subscriptionId) {
    return res.status(200).json(
      new ApiResponse(200, "Subscription already created.", {
        subscriptionId: doc.subscriptionId,
      }),
    );
  }

  if (doc.status === "creating" && doc.lockUntil && doc.lockUntil > now) {
    throw new ConflictError(
      "Subscription creation with this key is already in progress.",
    );
  }

  return null;
};

const createSubscription = asyncHandler(async (req, res) => {
  const { tier, interval } = req.body;
  const idempotencyKey = req.get("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new BadRequestError("Idempotency-Key is required.");
  }

  const plan = PLANS[`${tier}_${interval}`];

  if (!plan) {
    throw new BadRequestError("Invalid plan selected.");
  }

  const userId = req.user._id;
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + LEASE_MS);

  const existing = await Subscription.findOne({ userId });

  if (existing) {
    if (existing.idempotencyKey === idempotencyKey) {
      const replay = handleIdempotentReplay(existing, plan, now, res);
      if (replay) return replay;
    }

    if (existing.status === "created" && existing.subscriptionId) {
      if (existing.planId !== plan.razorpayPlanId) {
        throw new ConflictError(
          "A checkout for a different plan is already in progress.",
        );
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
        status: { $nin: BLOCKING },
        $or: [{ lockUntil: null }, { lockUntil: { $lte: now } }],
      },
      {
        $set: {
          lockUntil: leaseUntil,
          status: "creating",
          planId: plan.razorpayPlanId,
          idempotencyKey,
          subscriptionId: null,
          ...RESET,
        },
      },
      { returnDocument: "after", runValidators: true },
    );

    if (!claimed) {
      throw new ConflictError(
        "Another subscription operation is already in progress.",
      );
    }
  } else {
    try {
      await Subscription.create({
        userId,
        planId: plan.razorpayPlanId,
        status: "creating",
        idempotencyKey,
        subscriptionId: null,
        lockUntil: leaseUntil,
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      throw new ConflictError("Subscription creation is already in progress.");
    }
  }

  let razorpaySubscription;

  try {
    razorpaySubscription = await instance.subscriptions.create({
      plan_id: plan.razorpayPlanId,
      total_count: plan.totalCount,
      notes: {
        userId: userId.toString(),
        idempotencyKey,
        tier,
        interval,
      },
    });
  } catch (err) {
    await Subscription.findOneAndUpdate(
      { userId, idempotencyKey, status: "creating" },
      { $set: { status: "failed", lockUntil: null } },
    );

    console.error("Razorpay subscription creation failed:", err);
    throw err;
  }

  const updated = await Subscription.findOneAndUpdate(
    { userId, idempotencyKey, status: "creating" },
    {
      $set: {
        subscriptionId: razorpaySubscription.id,
        planId: plan.razorpayPlanId,
        status: "created",
        lockUntil: null,
      },
    },
    { returnDocument: "after", runValidators: true },
  );

  if (!updated) {
    throw new ConflictError("Subscription creation conflicted. Please retry.");
  }

  return res.status(201).json(
    new ApiResponse(201, "Subscription created successfully.", {
      subscriptionId: razorpaySubscription.id,
    }),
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

const acquireLease = async (subscription) => {
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + LEASE_MS);

  const locked = await Subscription.findOneAndUpdate(
    {
      _id: subscription._id,
      status: subscription.status,
      $or: [{ lockUntil: null }, { lockUntil: { $lte: now } }],
    },
    {
      $set: {
        lockUntil: leaseUntil,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!locked) {
    throw new ConflictError(
      "Another subscription operation is already in progress.",
    );
  }

  return locked;
};

const releaseLease = async (subscriptionId, lockUntil) => {
  await Subscription.updateOne(
    {
      _id: subscriptionId,
      lockUntil,
    },
    {
      $set: {
        lockUntil: null,
      },
    },
  );
};

const pauseSubscription = asyncHandler(async (req, res) => {
  const subscription = await acquireLease(req.subscription);

  try {
    const response = await instance.subscriptions.pause(
      subscription.subscriptionId,
      {
        pause_at: "now",
      },
    );

    return res
      .status(200)
      .json(
        new ApiResponse(200, "Pause request submitted successfully.", response),
      );
  } finally {
    await releaseLease(subscription._id, subscription.lockUntil);
  }
});

const resumeSubscription = asyncHandler(async (req, res) => {
  const subscription = await acquireLease(req.subscription);

  try {
    const response = await instance.subscriptions.resume(
      subscription.subscriptionId,
      {
        resume_at: "now",
      },
    );

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Resume request submitted successfully.",
          response,
        ),
      );
  } finally {
    await releaseLease(subscription._id, subscription.lockUntil);
  }
});

const cancelSubscription = asyncHandler(async (req, res) => {
  const subscription = await acquireLease(req.subscription);

  try {
    const response = await instance.subscriptions.cancel(
      subscription.subscriptionId,
      {
        cancel_at_cycle_end: subscription.status === "active",
      },
    );

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "Cancel request submitted successfully.",
          response,
        ),
      );
  } finally {
    await releaseLease(subscription._id, subscription.lockUntil);
  }
});

const changePlan = asyncHandler(async (req, res) => {
  const { tier, interval } = req.body;

  const planKey = `${tier}_${interval}`;
  const newPlan = PLANS[planKey];

  if (!newPlan) {
    throw new BadRequestError("Invalid plan selected.");
  }

  if (req.subscription.planId === newPlan.razorpayPlanId) {
    throw new BadRequestError("You are already on this plan.");
  }

  const currentPlan = PLAN_BY_RAZORPAY_ID[req.subscription.planId];

  if (!currentPlan) {
    throw new BadRequestError("Current subscription plan is invalid.");
  }

  if (newPlan.storageQuotaBytes < currentPlan.storageQuotaBytes) {
    const rootDirectory = await Directory.findById(req.user.rootDirId);

    if (!rootDirectory) {
      throw new NotFoundError("Root directory not found.");
    }

    if (rootDirectory.size > newPlan.storageQuotaBytes) {
      throw new BadRequestError(
        "You cannot downgrade to this plan because your current storage usage exceeds the new plan's quota.",
      );
    }
  }

  const subscription = await acquireLease(req.subscription);

  try {
    if (subscription.planId === newPlan.razorpayPlanId) {
      throw new BadRequestError("You are already on this plan.");
    }

    try {
      await instance.subscriptions.update(subscription.subscriptionId, {
        plan_id: newPlan.razorpayPlanId,
        schedule_change_at: "now",
      });
    } catch (err) {
      if (err.statusCode === 400) {
        throw new BadRequestError(
          "This subscription cannot be changed. Please cancel your current subscription and create a new one.",
        );
      }

      throw err;
    }

    return res.status(200).json(
      new ApiResponse(200, "Plan change requested.", {
        subscriptionId: subscription.subscriptionId,
      }),
    );
  } finally {
    await releaseLease(subscription._id, subscription.lockUntil);
  }
});

export {
  createSubscription,
  getSubscription,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
  changePlan,
};
