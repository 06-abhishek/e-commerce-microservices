import express, { Request, Response } from "express";

import dotenv from "dotenv";
import helmet from "helmet";
import compression from "compression";
import mongoSanitize from "express-mongo-sanitize";
import cookieParser from "cookie-parser";
import cors from "cors";
import morgan from "morgan";
import dayjs from "dayjs"; // lightweight datetime library
import customParseFormat from "dayjs/plugin/customParseFormat";
import { v4 as uuid } from "uuid";
import logger from "./utils/logger";

import { env } from "./config/zod";
import { connect_db } from "./config/db";
import { redis } from "./config/redis";

import { subscribe_to_queue } from "./utils/message_broker";
import { errorHandler } from "./middlewares/errorHandler.middlewares";
import profile_routes from "./routes/address.routes";

const app = express();
const PORT = env.PORT; // Configuring PORT from env

// .env configuration
dotenv.config();

app.use(helmet()); // Protects your app by setting various HTTP headers to enhance security
app.use(compression()); // Reduces the size of response bodies, making your application faster
app.use(mongoSanitize()); // Prevents NoSQL injection attacks by sanitizing user-submitted data
app.use(express.json()); // Parse incoming requests with JSON payloads
app.use(cookieParser()); // Parse cookies
app.use(cors({ origin: env.CLIENT_BASE_URL, credentials: true }));

dayjs.extend(customParseFormat);
morgan.token("custom-date", () => {
  // Define custom token for datetime
  return dayjs().format("DD-MM-YYYY hh:mm:ssA"); // 08-07-2024 08:23:23PM
});
app.use(
  morgan(
    // Logs request date, method, route, status, response time, IP address, `User-Agent` header from the request
    ":custom-date :method :url :status :response-time ms - :remote-addr :user-agent"
  )
);

connect_db(); // MongoDB Connection
subscribe_to_queue(); // RabbitMQ consumer

app.use(errorHandler); // Error Handling Middleware

app.use((req, res, next) => {
  const requestId = uuid();
  (req as any).requestId = requestId;

  logger.defaultMeta = { requestId };

  next();
});

app.use("/", profile_routes); // Import user profile routes

app.get("/health", async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      status: true,
      timestamp: new Date().toISOString(),
      service: "address-service",
    });
  } catch (err: any) {
    res.status(500).json({
      status: false,
      error: err.message,
      service: "address-service",
    });
  }
});

app.listen(PORT, () => {
  logger.info(`User Address service is listening on PORT: ${PORT}`);
});
