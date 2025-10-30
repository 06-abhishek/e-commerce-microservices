import { Response, NextFunction } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { Node_Type, Promise_Type } from "../utils/types";
import { env } from "../config/zod";
import logger from "../utils/logger";

import { send_email } from "../utils/sendotp";
import { valid_email, valid_password } from "../utils/validations";

import User from "../models/User";
import OTP from "../models/OTP";
import { publish_to_queue } from "../utils/mesasge_broker";

export const create_account = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { name, password, confirm_password, email } = req.body;

    if (!name || !password || !confirm_password || !email) {
      return res.status(400).json({
        status: false,
        message: "All fields are required.",
      });
    }

    if (password !== confirm_password) {
      return res.status(400).json({
        status: false,
        message: "password and confirm_password field must be same.",
      });
    }

    const is_valid_email = valid_email(email);
    if (!is_valid_email) {
      return res.status(400).json({
        status: false,
        message: "Please enter valid email.",
      });
    }
    const is_valid_password = valid_password(password);
    if (!is_valid_password) {
      return res.status(400).json({
        status: false,
        message:
          "Please enter valid password. Password must conatains at least 8 characters, one lowercase letter (a-z), one uppercase letter (A-Z), one digit (0-9), and one special character (!@#$%^&*)",
      });
    }

    const exists: any = await User.findOne({ email });
    if (exists && exists.verified) {
      return res.status(400).json({
        status: false,
        message: "User already exists and verified. Please login",
      });
    }
    if (exists && !exists.verified) {
      return res.status(400).json({
        status: false,
        message: "Account already registered, email verification is pending",
      });
    }

    const hashed_password = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      name,
      password: hashed_password,
      verified: false,
    });

    return res.status(200).json({
      status: true,
      message: "Account created successfully. Now verify your email.",
      user_email: user.email,
    });
  } catch (err: any) {
    next(err);
  }
};

export const login = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required." });
    }

    const is_valid_email = valid_email(email);
    if (!is_valid_email) {
      return res.status(400).json({
        status: false,
        message: "Please enter valid email.",
      });
    }

    const is_valid_password = valid_password(password);
    if (!is_valid_password) {
      return res.status(400).json({
        status: false,
        message:
          "Please enter valid password. Password must conatains at least 8 characters, one lowercase letter (a-z), one uppercase letter (A-Z), one digit (0-9), and one special character (!@#$%^&*)",
      });
    }

    const user: any = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: false,
        message: "User doesn't exists. Please create your account",
      });
    }
    if (user && !user.verified) {
      return res.status(404).json({
        status: false,
        message: "Your account setup is pending, please complete it",
      });
    }

    if (user.lock_until && user.lock_until > new Date()) {
      const unlock_time = Math.ceil(
        (user.lock_until.getTime() - new Date().getTime()) / 60000
      ); // minutes

      return res.status(423).json({
        status: false,
        message: `Account is locked. Try again in ${unlock_time} minutes.`,
      });
    }

    const is_correct_password = await bcrypt.compare(password, user?.password);

    if (!is_correct_password) {
      user.login_attempts += 1;

      if (user.login_attempts >= 5) {
        user.lock_until = new Date(Date.now() + 15 * 60 * 1000); // Lock for 15mins
        await user.save();

        return res.status(423).json({
          status: false,
          message:
            "Account locked due to too many failed attempts. Try again later.",
        });
      }

      await user.save();

      return res
        .status(400)
        .json({ status: 400, message: "Incorrect password" });
    }

    user.login_attempts = 0;
    user.lock_until = undefined;
    await user.save();

    return res.status(200).json({
      status: true,
      message: "User logged in successfully.",
      user_email: user.email,
    });
  } catch (err: any) {
    next(err);
  }
};

export const logout = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    res.clearCookie("otp_verification_token", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
    });

    res.clearCookie("auth_token_for_ecom_is_course", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
    });

    res.clearCookie("refresh_token_for_ecom_is_course", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      status: true,
      message: "User logged out successfully",
    });
  } catch (err: any) {
    next(err);
  }
};

export const send_otp = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { email, purpose } = req.body;

    if (!email || !purpose) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required." });
    }

    if (!["signup", "login", "forgot_password"].includes(purpose)) {
      return res.status(400).json({
        status: false,
        message: "Purpose is must be for sign up, login or forgot password",
      });
    }

    const is_valid_email = valid_email(email);
    if (!is_valid_email) {
      return res
        .status(400)
        .json({ status: false, message: "Please enter valid email." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        status: false,
        message: "User doesn't exists. Please create your account first.",
      });
    }

    if (user.otp_lock_until && user.otp_lock_until > new Date()) {
      const unlock_time = Math.ceil(
        (user.otp_lock_until.getTime() - new Date().getTime()) / 60000
      );

      return res.status(423).json({
        status: false,
        message: `OTP request is locked due to multiple failed attempts. Try again in ${unlock_time} minutes.`,
      });
    }

    const user_otp = await OTP.findOne({ email, purpose });

    const otp = crypto.randomInt(100000, 999999).toString();
    const subject = "Verify your account";
    const message = `Your One-Time Password (OTP) for verifying your account is: ${otp}. Please enter this OTP to complete your registration. This code is valid for 10 minutes. Do not share this OTP with anyone. If you did not request this, please ignore this email. Thank you, The Chat App Team`;
    const hashed_otp = await bcrypt.hash(otp, 10);

    const current_time = new Date().getTime();

    let otp_data: any;

    if (user_otp) {
      const created_time = new Date(user_otp.createdAt).getTime();
      const time_passed = (current_time - created_time) / 1000;

      if (time_passed < 90) {
        const wait_time = Math.ceil(90 - time_passed);

        return res.status(400).json({
          status: false,
          message: `OTP already sent, wait for ${wait_time} for resend`,
        });
      }

      try {
        await send_email(email, subject, message);
      } catch (err) {
        return res
          .status(400)
          .json({ status: false, message: `Failed to send otp to ${email}` });
      }

      otp_data = await OTP.findOneAndUpdate(
        { email, purpose },
        { otp: hashed_otp, createdAt: new Date() }
      );
    } else {
      try {
        await send_email(email, subject, message);
      } catch (err) {
        return res
          .status(400)
          .json({ status: false, message: `Failed to send otp to ${email}` });
      }

      otp_data = await OTP.create({
        email,
        otp: hashed_otp,
        purpose,
      });
    }

    console.log(
      "=====================================================================================",
      otp,
      "====================================================================================="
    );

    return res.status(200).json({
      status: false,
      message: `OTP sent successfully to ${email}`,
      email: otp_data.email,
      purpose: otp_data.purpose,
      // otp, // Remove OTP from response after testing
    });
  } catch (err: any) {
    next(err);
  }
};

export const verify_otp = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { email, otp, purpose } = req.body;

    let userType: string = "existing";

    if (!email || !otp || !purpose) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required" });
    }
    if (!["signup", "login", "forgot_password"].includes(purpose)) {
      return res.status(400).json({
        status: false,
        message: "Purpose is must be for sign up, login or forgot password",
      });
    }

    const user: any = await User.findOne({ email });

    if (user?.otp_lock_until && user.otp_lock_until > new Date()) {
      const unlock_time = Math.ceil(
        (user.otp_lock_until.getTime() - new Date().getTime()) / 60000
      );

      return res.status(423).json({
        status: false,
        message: `OTP request is locked due to multiple failed attempts. Try again in ${unlock_time} minutes.`,
      });
    }

    const otp_data: any = await OTP.findOne({ email, purpose });

    if (!otp_data) {
      return res.status(404).json({
        status: false,
        message: `${email} haven't raised to send otp. Please enter correct email.`,
      });
    }

    const is_valid_otp: any = await bcrypt.compare(otp, otp_data?.otp);

    if (!is_valid_otp) {
      user.otp_attempts += 1;

      if (user.otp_attempts >= 5) {
        user.otp_lock_until = new Date(Date.now() + 15 * 60 * 1000); // Lock OTP requests for 15mins

        await user.save();

        await OTP.findOneAndDelete({ email, purpose });

        return res.status(423).json({
          status: false,
          message:
            "Account locked due to too many failed attempts. Try again later.",
        });
      }

      await user.save();
      return res.status(400).json({
        status: false,
        message: "Invalid otp. Please enter correct otp.",
      });
    }

    // Send a verification token for reset password
    if (purpose === "forgot_password") {
      const otp_verification_payload = {
        email,
        otp_verified: true,
      };

      const otp_verification_token = jwt.sign(
        otp_verification_payload,
        env.JWT_SECRET_KEY,
        {
          expiresIn: "15m",
        }
      );

      res.cookie("otp_verification_token-for-ecom", otp_verification_token, {
        httpOnly: true, // not accessible by JS
        secure: env.NODE_ENV === "production", // HTTPS only in prod
        sameSite: "lax", // protects against CSRF
        maxAge: 15 * 60 * 1000, // 15mins
      });
    }

    await OTP.deleteOne({ email, purpose });

    // If user is new - set him verified
    if (
      user.password &&
      user.password !== "" &&
      user.name &&
      user.name !== "" &&
      user.verified === false
    ) {
      user.verified = true;

      userType = "new";
      await user.save();

      // const message_payload = {
      //   userId: user._id,
      //   email: user.email,
      //   isAdmin: user.isAdmin,
      // };
      // await publish_to_queue("USER_VERIFIED", message_payload);

      // await publish_to_queue("AUTHENTICATION", {
      //   type: "user.signup",
      //   data: {
      //     email: user.email,
      //     subject: "Your account created successfully",
      //     message: "",
      //   },
      // });
    }

    if (!user?.verified) {
      return res.status(400).json({
        status: false,
        message: "Something went wrong. Password and Name field in missing.",
      });
    }

    user.otp_attempts = 0;
    user.otp_lock_until = undefined;
    await user.save();

    // Access Token: valid for 15mins
    const access_token_payload = {
      user: {
        id: user._id,
        email: user.email,

        verified: user.verified,
        isAdmin: user.isAdmin,
      },
    };
    const access_token = jwt.sign(access_token_payload, env.JWT_SECRET_KEY, {
      expiresIn: "30d",
      // expiresIn: "15m",
    });

    // Refresh Token: valid for 30days
    const refresh_token_payload = {
      userId: user._id,
    };
    const refresh_token = jwt.sign(
      refresh_token_payload,
      env.JWT_REFRESH_SECRET_KEY,
      { expiresIn: "30d" }
    );

    const hashed_refresh_token = await bcrypt.hash(refresh_token, 10);
    user.refresh_token = hashed_refresh_token;
    await user.save();

    res.cookie("auth_token_for_ecom_is_course", access_token, {
      httpOnly: true, // not accessible by JS
      secure: env.NODE_ENV === "production", // HTTPS only in prod
      sameSite: "lax", // protects against CSRF
      // maxAge: 15 * 60 * 1000, // 15mins
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.cookie("refresh_token_for_ecom_is_course", refresh_token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      status: true,
      message: "OTP verified.",
      user_email: user.email,
      userType,
      purpose,
    });
  } catch (err: any) {
    next(err);
  }
};

export const refresh_token = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const token = req.cookies.refresh_token_for_ecom_is_course;

    if (!token) {
      return res
        .status(401)
        .json({ status: false, message: "No refresh token" });
    }

    const payload: any = jwt.verify(token, env.JWT_REFRESH_SECRET_KEY);

    const user: any = await User.findById(payload.userId);

    if (!user) {
      return res.status(403).json({ status: false, message: "Access denied" });
    }

    const ok = await bcrypt.compare(token, user?.refresh_token);

    if (!ok) {
      return res.status(403).json({ status: false, message: "Invalid token" });
    }

    const new_access_token = {
      user: {
        id: user._id,
        email: user.email,

        verified: user.verified,
        isAdmin: user.isAdmin,
      },
    };
    const access_token = jwt.sign(new_access_token, env.JWT_SECRET_KEY, {
      expiresIn: "15m",
    });

    res.cookie("auth_token_for_ecom_is_course", access_token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 15 * 60 * 1000,
    });

    return res
      .status(200)
      .json({ status: true, message: "Access token refreshed" });
  } catch (err: any) {
    next(err);
  }
};

export const reset_password = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { password, confirm_password, email } = req.body;

    if (!password || !confirm_password || !email) {
      return res.status(400).json({
        status: false,
        message: "All fields are required.",
      });
    }

    if (password !== confirm_password) {
      return res.status(400).json({
        status: false,
        message: "password and confirm_password field must be same.",
      });
    }

    const is_valid_password = valid_password(password);
    if (!is_valid_password) {
      return res.status(400).json({
        status: false,
        message:
          "Please enter valid password. Password must conatains at least 8 characters, one lowercase letter (a-z), one uppercase letter (A-Z), one digit (0-9), and one special character (!@#$%^&*)",
      });
    }

    const is_valid_email = valid_email(email);
    if (!is_valid_email) {
      return res.status(400).json({
        status: false,
        message: "Please enter valid email",
      });
    }

    const hashed_password = await bcrypt.hash(password, 10);

    const user_extsts = await User.findOneAndUpdate(
      {
        email,
        verified: true,
      },
      {
        password: hashed_password,
      }
    );

    if (!user_extsts) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    res.clearCookie("otp_verification_token", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      status: true,
      message: "Password reset successfully",
      user_email: user_extsts.email,
    });
  } catch (err: any) {
    next(err);
  }
};

export const get_session = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const user = req.user;

    if (!user) {
      return res
        .status(401)
        .json({ status: false, message: "No active session", user: null });
    }

    return res.status(200).json({
      status: true,
      user: {
        id: user.id,
        email: user.email,
        verified: user.verified,
        isAdmin: user.isAdmin,
      },
    });
  } catch (err) {
    next(err);
  }
};
