import rateLimit from "express-rate-limit";

export const otpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15mins
  max: 5, // Each IP only requests 5 times per windowMs
  message: {
    status: false,
    message: "Too many OTP requests from this IP, please try again later.",
  },
});
