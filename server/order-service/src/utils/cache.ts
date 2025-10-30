import { redis } from "../config/redis";

export const get_cache = async (key: string) => {
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error("Redis get_cache error:", err);
    return null;
  }
};

export const set_cache = async (
  key: string,
  value: any,
  ttl_seconds: number
) => {
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttl_seconds);
  } catch (err) {
    console.error("Redis set_cache error:", err);
  }
};

export const delete_cache = async (key: string) => {
  try {
    await redis.del(key);
  } catch (err) {
    console.error("Redis delete_cache error:", err);
  }
};
