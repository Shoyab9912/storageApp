import rateLimit from "express-rate-limit";
import  {ApiError} from "../utils/ApiError.js";

const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
   handler: (_req, _res, next) => {
    next(new ApiError(429, "Too many requests, please try again later."));
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  limit: 10,
  handler: (_req, _res, next) => {
    next(
      new ApiError(
        429,
        "Too many failed authentication attempts. Please try again in 15 minutes.",
      ),
    );
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});


 const otpRateLimiter = rateLimit({
  windowMs: 15  *  60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new ApiError(
        429,
        "Too many OTP requests. Please try again in 1 minute.",
      ),
    );
  }
});

 const otpVerifyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new ApiError(
        429,
        "Too many failed OTP verification attempts. Please try again in 15 minutes.",
      ),
    );
  }
});


const forgotPasswordEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  keyGenerator: (req) => req.body.email,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new ApiError(
        429,
        "Too many password reset requests for this email. Please try again in 15 minutes.",
      ),
    );
  },
});

export { generalRateLimiter, authRateLimiter,otpRateLimiter,otpVerifyRateLimiter,forgotPasswordEmailLimiter };
