import { model, Schema } from "mongoose";

const webhookEventSchema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true },
    subscriptionId: { type: String, index: true, default: null },
  },
  { timestamps: true },
);



webhookEventSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 30 },
);

export const WebhookEvent = model("WebhookEvent", webhookEventSchema);