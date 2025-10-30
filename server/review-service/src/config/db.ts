import mongoose, { ConnectOptions } from "mongoose";
import { env } from "./zod";
import logger from "../utils/logger";

const mongodb_uri = env.MONGO_URI;
if (
  !mongodb_uri ||
  (!mongodb_uri.startsWith("mongodb://") &&
    !mongodb_uri.startsWith("mongodb+srv://"))
) {
  throw new Error(
    "MONGO_URI is not set or invalid. It must start with 'mongodb://' or 'mongodb+srv://'"
  );
}

export const connect_db = async () => {
  try {
    await mongoose.connect(mongodb_uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    } as ConnectOptions);
    logger.info("MongoDB connected successfully.");
  } catch (error) {
    logger.error("MongoDB connection error:", error);
    process.exit(1);
  }
};
