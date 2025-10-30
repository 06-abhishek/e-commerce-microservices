import { redis } from "../config/redis";

interface CartItem {
  productId: string;
  qty: number;
  priceAtAdd?: number;
  name?: string;
  image?: string;
}
interface Cart {
  userId: string;
  items: CartItem[];
  updatedAt?: Date;
}

const CART_PREFIX = "cart:";

export const cartKey = (userId: string) => `${CART_PREFIX}${userId}`;

export async function get_cart_from_redis(userId: string): Promise<Cart> {
  const key = cartKey(userId);
  const raw = await redis.get(key);

  if (!raw) return { userId, items: [] };

  try {
    return JSON.parse(raw) as Cart;
  } catch (err) {
    await redis.del(key);
    return { userId, items: [] };
  }
}

export async function save_cart_to_redis(userId: string, cart: Cart) {
  const key = cartKey(userId);
  const ttl = +(process.env.CART_TTL_SECONDS || 60 * 60 * 24 * 30);

  await redis.set(key, JSON.stringify(cart), "EX", ttl);
  return true;
}

export async function delete_cart_from_redis(userId: string) {
  return redis.del(cartKey(userId));
}
