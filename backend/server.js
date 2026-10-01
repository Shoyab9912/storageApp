import "./cron/subscriptionCleanup.cron.js";
import { app } from "./app.js";
import connectDb from "./config/db.js";
import mongoose from "mongoose";
import redis from "./config/redis.js";

const PORT = process.env.PORT || 4000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

let server;
let isShuttingDown = false;

connectDb()
  .then(() => {
    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });



  async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received. Shutting down...`);

  const forceExit = setTimeout(() => {
    console.error("Forced shutdown after timeout.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref(); 
 
  
  const results = await Promise.allSettled([
    server
      ? new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
      : Promise.resolve(),
    mongoose.connection.close(),
    redis.quit(),
  ]);

  results.forEach((r, i) => {
    const label = ["HTTP server", "MongoDB", "Redis"][i];
    if (r.status === "fulfilled") console.log(`${label} closed.`);
    else console.error(`${label} close failed:`, r.reason);
  });

  clearTimeout(forceExit);
  process.exit(exitCode);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  shutdown("uncaughtException", 1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  shutdown("unhandledRejection", 1);
});