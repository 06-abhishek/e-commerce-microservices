import mongoose from "mongoose";

const OtpSchema = new mongoose.Schema({
  email: { type: String, require: true },
  otp: { type: String, require: true },

  purpose: {
    type: String,
    enum: ["signup", "login", "forgot_password"],
    require: true,
  },

  createdAt: {
    type: Date,
    default: Date.now,
    index: { expireAfterSeconds: 600 },
  },
});

OtpSchema.index({ email: 1 });

export default mongoose.model("OTP", OtpSchema);
