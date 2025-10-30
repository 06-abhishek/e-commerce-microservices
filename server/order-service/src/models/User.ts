import mongoose from "mongoose";

const email_regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const UserProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "userId is required"],
      unique: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      validate: {
        validator: (value: string) => email_regex.test(value),
        message: "Invalid email format",
      },
      unique: true,
    },

    isAdmin: { type: Boolean, default: false },
  },
  { timestamps: true }
);

UserProfileSchema.index({ email: 1 });
UserProfileSchema.index({ userId: 1 });

export default mongoose.model("User", UserProfileSchema);
