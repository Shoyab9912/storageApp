import express from "express";
import { checkAuth } from "../middlewares/auth.middleware.js";
import {
  createSubscription,
  getSubscription,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
  changePlan,
} from "../controllers/subscription.controller.js";
import {
  loadSubscription,
  checkSubscriptionStatus,
} from "../middlewares/subscription.middleware.js";
import {
  validateBody,

} from "../middlewares/validation.middleware.js";
import {
  subscriptionPlanSchema,
} from "../validators/subscription.validator.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

const router = express.Router();

router.use(checkAuth);
router.use(requireCsrf)

router.get("/", loadSubscription, getSubscription);

router.post(
  "/",
  validateBody(subscriptionPlanSchema),
  createSubscription
);

router.post(
  "/pause",
  loadSubscription,
  checkSubscriptionStatus("active"),
  pauseSubscription
);

router.post(
  "/resume",
  loadSubscription,
  checkSubscriptionStatus("paused"),
  resumeSubscription
);

router.post(
  "/cancel",
  loadSubscription,
  checkSubscriptionStatus("active", "paused", "authenticated"),
  cancelSubscription
);

router.patch(
  "/change-plan",
  loadSubscription,
  checkSubscriptionStatus("active"),
  validateBody(subscriptionPlanSchema),
  changePlan
);

export default router;