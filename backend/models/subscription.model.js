import { Schema, model } from "mongoose";

const subscriptionSchema = new Schema(
  {
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
    subscriptionId: {
      type: String,
      default: null,
    },
    planId: {
      type: String,
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: [
        "creating",
        "created",
        "active",
        "pending",
        "halted",
        "paused",
        "cancelled",
        "expired",
        "authenticated",
        "failed",
        "completed"
      ],
      default: "creating",
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    resumedAt: {
      type: Date,
      default: null,
    },
    gracePeriodEndsAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    lastChargedAt: {
      type: Date,
      default: null,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

subscriptionSchema.index(
  { subscriptionId: 1 },
  {
    unique: true,
    partialFilterExpression: { subscriptionId: { $type: "string" } },
  },
);

subscriptionSchema.index(
  { status: 1, gracePeriodEndsAt: 1 },
  { partialFilterExpression: { status: "cancelled" } },
);

const Subscription = model("Subscription", subscriptionSchema);

export default Subscription;
