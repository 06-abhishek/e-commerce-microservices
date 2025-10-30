import Redis from "ioredis";
import { env } from "./zod";
import logger from "../utils/logger";

export const redis = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
});

redis.on("ready", () => {
  logger.info("Redis connected successfully.");
});
redis.on("error", (error) => {
  logger.error("Redis connection error:", error);
});
