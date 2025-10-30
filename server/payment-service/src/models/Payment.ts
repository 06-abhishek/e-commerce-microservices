import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, index: true },

    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },

    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },

    status: {
      type: String,
      enum: ["created", "paid", "failed", "refunded"],
      default: "created",
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    receiptUrl: { type: String },

    refund: {
      requested: { type: Boolean, default: false },
      reason: { type: String },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Payment", PaymentSchema);
