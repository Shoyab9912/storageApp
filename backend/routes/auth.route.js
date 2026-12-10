import express from "express";
import {
  userRegister,
  verifyUserOtp,
  resendUserOtp,
  login,
  logout,
  loginWithGoogle,
  gitHubLogin,
  gitHubCallback,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";
import { checkAuth } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validation.middleware.js";
import {
  authRateLimiter,
  otpRateLimiter,
  otpVerifyRateLimiter,
  forgotPasswordEmailLimiter,
} from "../middlewares/ratelimit.middleware.js";
import {
  registerSchema,
  verifyOTPSchema,
  resendOTPSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/authSchema.validator.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

const router = express.Router();

router.post(
  "/register",
  authRateLimiter,
  otpRateLimiter,
  validateBody(registerSchema),
  userRegister,
);

router.post(
  "/verify-otp",
  authRateLimiter,
  validateBody(verifyOTPSchema),
  otpVerifyRateLimiter,
  verifyUserOtp,
);

router.post(
  "/resend-otp",
  authRateLimiter,
  otpRateLimiter,
  validateBody(resendOTPSchema),
  resendUserOtp,
);

router.post("/login", authRateLimiter, validateBody(loginSchema), login);
router.post("/logout", checkAuth, requireCsrf, logout);
router.post(
  "/forgot-password",
  authRateLimiter,
  otpRateLimiter,
  validateBody(forgotPasswordSchema),
  forgotPasswordEmailLimiter,
  forgotPassword,
);

router.post(
  "/reset-password",
  authRateLimiter,
  otpVerifyRateLimiter,
  validateBody(resetPasswordSchema),
  resetPassword,
);

router.post("/google", authRateLimiter, loginWithGoogle);
router.get("/github", authRateLimiter, gitHubLogin);
router.get("/github/callback", authRateLimiter, gitHubCallback);

export default router;
