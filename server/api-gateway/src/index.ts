// src/index.ts
import express, { Request, Response } from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import compression from "compression";
import mongoSanitize from "express-mongo-sanitize";
import cookieParser from "cookie-parser";
import cors from "cors";
import morgan from "morgan";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { v4 as uuid } from "uuid";
import logger from "./utils/logger";
import { setup_proxy } from "./utils/proxy";
import { env } from "./config/zod";

dotenv.config();

const app = express();
const PORT = env.PORT || 5000;

// Security & performance middlewares that do NOT consume the body stream
app.use(helmet());
app.use(compression());
app.use(mongoSanitize());
app.use(cookieParser());
app.use(cors({ origin: env.CLIENT_BASE_URL, credentials: true }));

// Logging
dayjs.extend(customParseFormat);
morgan.token("custom-date", () => dayjs().format("DD-MM-YYYY hh:mm:ssA"));
app.use(
  morgan(
    ":custom-date :method :url :status :response-time ms - :remote-addr :user-agent"
  )
);

// Request id
app.use((req, res, next) => {
  const requestId = uuid();
  (req as any).requestId = requestId;
  logger.defaultMeta = { requestId };
  next();
});

/**
 * IMPORTANT: Register the proxy BEFORE body-parsing middleware if you want streaming behavior.
 * If you need to parse JSON at gateway for some routes, either:
 *  - Place proxies before express.json() (recommended), OR
 *  - Keep express.json() but ensure proxy.ts's onProxyReq writes req.body (we implemented that).
 *
 * Here I register the proxy first so streaming requests (file uploads, large payloads) are proxied efficiently.
 */
setup_proxy(app);

// If you need body parsing for admin or gateway-specific routes, add express.json AFTER proxy registration.
app.use(express.json({ limit: "5mb" })); // used only for non-proxied routes

// Example health
app.get("/health", async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      status: true,
      timestamp: new Date().toISOString(),
      service: "api-gateway",
    });
  } catch (err: any) {
    res.status(500).json({
      status: false,
      error: err.message,
      service: "api-gateway",
    });
  }
});

// Graceful shutdown handling
const server = app.listen(PORT, () => {
  logger.info(`API Gateway is listening on PORT: ${PORT}`);
});

process.on("SIGINT", () => {
  logger.info("SIGINT received, closing server...");
  server.close(() => {
    logger.info("Server closed");
    process.exit(0);
  });
});
