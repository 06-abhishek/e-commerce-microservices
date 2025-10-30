// This code loads environment variables from a .env file and strictly validates them to ensure the application has all the required configurations to run securely and reliably.

import { z } from "zod";

import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),

  PORT: z.string().transform(Number),
  CLIENT_BASE_URL: z.string().url(),

  AUTH_SERVICE: z.string().url(),
  ADDRESS_SERVICE: z.string().url(),

  PRODUCT_SERVICE: z.string().url(),
  CART_SERVICE: z.string().url(),

  ORDER_SERVICE: z.string().url(),
  PAYMENT_SERVICE: z.string().url(),

  NOTIFICATION_SERVICE: z.string().url(),

  REVIEW_SERVICE: z.string().url(),
});

export const env = envSchema.parse(process.env);
