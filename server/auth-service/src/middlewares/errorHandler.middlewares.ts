import { Request, Response, NextFunction } from "express";
import { env } from "../config/zod";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const status = err.status || 500;
  const message = err.message || "Internal server error";

  res.status(status).json({
    status: false,
    message,
    error: env.NODE_ENV === "development" ? err.stack : undefined,
  });
}
