import { Response, NextFunction } from "express";
import { Node_Type, Promise_Type } from "../utils/types";
import { env } from "../config/zod";

import jwt from "jsonwebtoken";
import User from "../models/User";
import mongoose from "mongoose";
const jwt_secret = env.JWT_SECRET_KEY || "";

export const validate = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const token = req.cookies?.auth_token_for_ecom_is_course;

    if (!token) {
      return res.status(401).json({ status: false, message: "Invalid token." });
    }

    const decode: any = jwt.verify(token, jwt_secret);

    const userId = new mongoose.Types.ObjectId(decode.user.id);

    const user_extsts = await User.exists({
      _id: userId,
      verified: true,
    });

    if (!user_extsts) {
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
    if (!req.user.IsAdmin) {
      return res
        .status(403)
        .json({ message: "Access denied. Allowed Admin only." });
    }

    next();
  } catch (err) {
    next(err);
  }
};

export const verify_otp_token = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const token = req.cookies?.otp_verification_token;

    if (!token) {
      return res.status(400).json({ status: false, message: "Invalid token." });
    }

    const decode: any = jwt.verify(token, jwt_secret);

    const user = await User.exists({ email: decode.email });

    if (!user) {
      return res.status(404).json({ status: false, message: "User not found" });
    }

    if (!decode.otp_verified) {
      return res.status(400).json({ status: false, message: "Access denied" });
    }

    next();
  } catch (err) {
    next(err);
  }
};
