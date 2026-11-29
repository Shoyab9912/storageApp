import { env } from "./env.js";
import { Redis } from "ioredis";

const redis = new Redis(env.REDIS_URL,{
  maxRetriesPerRequest: null,
});

redis.on("connect", () => {
  console.log("Connected to Redis");
});

redis.on("error", (err) => {
  console.error("Redis error:", err);
});


export default redis;
