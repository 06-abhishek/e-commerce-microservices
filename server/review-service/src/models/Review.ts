import mongoose from "mongoose";

const ReviewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    rating: { type: Number, required: true, min: 1, max: 5 },

    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, trim: true, maxlength: 2000 },
    images: [
      {
        url: { type: String },
        alt: { type: String },
      },
    ],

    helpful: {
      up: { type: Number, default: 0 },
      down: { type: Number, default: 0 },
    },
    voters: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        vote: { type: String, enum: ["up", "down"] },
      },
    ],

    // Event log for audit trail
    events: [
      {
        type: { type: String },
        payload: { type: Object },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

ReviewSchema.index({ productId: 1, userId: 1 }, { unique: true });

export default mongoose.model("Review", ReviewSchema);
