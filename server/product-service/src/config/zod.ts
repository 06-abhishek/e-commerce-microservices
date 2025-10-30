// This code loads environment variables from a .env file and strictly validates them to ensure the application has all the required configurations to run securely and reliably.

import { z } from "zod";

import dotenv from "dotenv";
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),

  PORT: z.string().transform(Number),
  MONGO_URI: z.string().url(),

  CLIENT_BASE_URL: z.string().url(),

  RABBITMQ_URL: z.string().url(),

  JWT_SECRET_KEY: z.string(),

  REDIS_HOST: z.string(),
  REDIS_PORT: z
    .string()
    .default("6379")
    .transform((val) => parseInt(val, 10)),

  CLOUDINARY_CLOUD_NAME: z
    .string()
    .min(1, { message: "Cloud name is required." }),
  CLOUDINARY_API_KEY: z.string().min(1, { message: "API key is required." }),
  CLOUDINARY_API_SECRET: z
    .string()
    .min(1, { message: "API secret is required." }),
});

export const env = envSchema.parse(process.env);
