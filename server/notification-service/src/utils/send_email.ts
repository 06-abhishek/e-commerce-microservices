import nodemailer from "nodemailer";
import { env } from "../config/zod";
import logger from "./logger";

import dotenv from "dotenv";
dotenv.config();

const user = env.EMAIL_USER;
const password = env.EMAIL_PASS;

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: user,
    pass: password,
  },
});

export const send_email = async (
  send_to_email: string,
  subject: string,
  message: string,
  reason: string
) => {
  try {
    await transporter.sendMail({
      from: user,
      to: send_to_email,

      subject: subject,
      text: message,
    });

    logger.info(`${reason} ====================== Email-notification sent!`);
  } catch (err) {
    logger.error("Error while sending otp via email: ", err);
  }
};
