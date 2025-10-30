import express from "express";
const router = express.Router();

import * as controllers from "../controllers/auth.controller";
import * as auth_middlewares from "../middlewares/auth.middlewares";
import { otpRateLimiter } from "../middlewares/rateLimiter.middlewares";

router.post("/signup", controllers.create_account);
router.post("/login", controllers.login);
router.post("/logout", controllers.logout);

router.post("/send_otp", otpRateLimiter, controllers.send_otp);
router.post("/verify_otp", controllers.verify_otp);
router.post("/refresh_token", controllers.refresh_token);

router.post(
  "/reset_password",
  auth_middlewares.verify_otp_token,
  controllers.reset_password
);

router.get("/session", auth_middlewares.validate, controllers.get_session);

export default router;
