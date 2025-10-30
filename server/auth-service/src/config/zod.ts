// This code loads environment variables from a .env file and strictly validates them to ensure the application has all the required configurations to run securely and reliably.

import { z } from "zod";

import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),

  PORT: z.string().transform(Number),
  MONGO_URI: z.string().url(),

  CLIENT_BASE_URL: z.string().url(),

  EMAIL_USER: z.string(),
  EMAIL_PASS: z.string(),

  JWT_SECRET_KEY: z.string(),
  JWT_REFRESH_SECRET_KEY: z
    .string()
    .min(
      32,
      "JWT_REFRESH_SECRET_KEY must be a string of at least 32 characters."
    ),

  RABBITMQ_URL: z.string().url(),
});

export const env = envSchema.parse(process.env);
