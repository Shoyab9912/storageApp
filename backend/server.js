import { env } from "./config/env.js";
import mongoose from "mongoose";
import { app } from "./app.js";
import connectDb from "./config/db.js";
import redis from "./config/redis.js";
import { emailWorker } from "./workers/email.worker.js";
import { billingWorker } from "./workers/billing.worker.js";

const PORT = Number(env.PORT) || 4000;
const SHUTDOWN_TIMEOUT_MS = 30_000;

let shuttingDown = false;

async function start() {
  await connectDb();

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  const shutdown = async (reason, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Shutting down (${reason})...`);

    const forceExit = setTimeout(() => {
      console.error("Shutdown timed out, forcing exit.");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    try {
      
      const closeServer = new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );

      server.closeIdleConnections?.();
      await closeServer;

      const workerResults = await Promise.allSettled([
        emailWorker.close(),
        billingWorker.close(),
      ]);

   
      const dbResults = await Promise.allSettled([
        mongoose.connection.close(),
        redis.quit(),
      ]);

      for (const result of [...workerResults, ...dbResults]) {
        if (result.status === "rejected") {
          console.error("Cleanup error:", result.reason);
          exitCode = 1;
        }
      }

      clearTimeout(forceExit);
      console.log("Shutdown complete.");
      process.exit(exitCode);
    } catch (err) {
      console.error("Error during shutdown:", err);
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("unhandledRejection", (err) => {
    console.error("Unhandled rejection:", err);
    shutdown("unhandledRejection", 1);
  });
  process.on("uncaughtException", (err) => {
    console.error("Uncaught exception:", err);
    shutdown("uncaughtException", 1);
  });
}

start().catch((err) => {
  console.error("Startup failed:", err);
  process.exit(1);
});
