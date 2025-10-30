import mongoose from "mongoose";

const email_regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const UserSchema = new mongoose.Schema(
  {
    name: { type: String },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (value: string) => email_regex.test(value),
        message: "Invalid email format",
      },
    },

    password: { type: String },

    verified: { type: Boolean, default: false },
    isAdmin: { type: Boolean, default: false },

    login_attempts: { type: Number, default: 0 },
    lock_until: { type: Date },

    otp_attempts: { type: Number, default: 0 },
    otp_lock_until: { type: Date },

    isBanned: { type: Boolean, default: false },
    banned_until: { type: Date },

    refresh_token: { type: String },
  },

  { timestamps: true }
);

UserSchema.index({ email: 1 });

export default mongoose.model("Users", UserSchema);
