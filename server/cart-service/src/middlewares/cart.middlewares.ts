import { Response, NextFunction } from "express";
import { Node_Type, Promise_Type } from "../utils/types";
import { env } from "../config/zod";

import jwt from "jsonwebtoken";

const auth_jwt_secret = env.JWT_SECRET_KEY || "";

export const validate = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const token = req.cookies.auth_token_for_ecom_is_course;

    if (!token) {
      return res.status(400).json({ status: false, message: "Invalid token" });
    }

    const decode: any = jwt.verify(token, auth_jwt_secret);

    if (!decode.user.verified) {
      return res.status(400).json({ status: false, message: "Access denied" });
    }

    req.user = decode.user;

    next();
  } catch (err) {
    next(err);
  }
};

export const isAdmin = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({
        message: "Access denied. Allowed Admin only.",
      });
    }

    next();
  } catch (err) {
    next(err);
  }
};
