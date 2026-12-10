import { env } from "./config/env.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import fileRoutes from "./routes/file.route.js";
import directoryRoutes from "./routes/directory.route.js";
import userRoutes from "./routes/user.route.js";
import authRoutes from "./routes/auth.route.js";
import shareRoutes from "./routes/share.route.js";
import subscriptionRoutes from "./routes/subscription.route.js";
import webhookRoutes from "./routes/webhookEvent.route.js";
import healthRoutes from "./routes/health.route.js";
import searchRoutes from "./routes/search.route.js"
import adminRoutes from "./routes/admin.route.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import { generalRateLimiter } from "./middlewares/ratelimit.middleware.js";

const app = express();

const allowedOrigins = [env.CLIENT_URL,"http://localhost:4173"]

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://*.razorpay.com"],
        connectSrc: ["'self'", "https://*.razorpay.com"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https://*.razorpay.com"],
        frameSrc: ["'self'", "https://*.razorpay.com"],
        frameAncestors: ["'none'"],
      },
    },
  }),
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-csrf-token", "Idempotency-Key"],
  }),
);

app.use(
  "/api/v1/webhooks",
  express.raw({ type: "application/json" }),
  webhookRoutes,
);

app.use(express.json());
app.use(express.urlencoded({ extended: true}));
app.use(cookieParser(env.COOKIE_SECRET));

 app.use("/api/v1", generalRateLimiter);

app.use("/api/v1/users", userRoutes);
app.use("/api/v1/directories", directoryRoutes);
app.use("/api/v1/files", fileRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/shares", shareRoutes);
app.use("/api/v1/subscriptions", subscriptionRoutes);
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/search",searchRoutes)

app.use(errorHandler);

export { app };