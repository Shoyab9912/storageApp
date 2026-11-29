import * as z from "zod";

const TIERS = ["basic","pro","premium"]
const INTERVALS = ["monthly","yearly"]

export const subscriptionPlanSchema = z.object({
  tier: z.enum(TIERS, {
    error: "Invalid tier. Must be basic, pro, or premium.",
  }),
  interval: z.enum(INTERVALS, {
    error: "Invalid interval. Must be monthly or yearly.",
  }),
});
