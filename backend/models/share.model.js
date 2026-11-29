import { Schema, model } from "mongoose";

const shareSchema = new Schema(
  {
    resourceId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
     resourceType: {
      type: String,
      enum: ["file", "directory"],
      required: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    shareType: {
      type: String,
      enum: ["email", "link"],
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    token: {
      type: String,
      default: null,
    },
    permission: {
      type: String,
      enum: ["viewer", "editor"],
      required: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);


shareSchema.index(
  { resourceId: 1, resourceType: 1, shareType: 1, userId: 1 },
  { unique: true },
);

shareSchema.index(
  { token: 1 },
  { unique: true, partialFilterExpression: { shareType: "link" } },
);

shareSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { shareType: "link" } },
);

const Share = model("Share", shareSchema);

export default Share;