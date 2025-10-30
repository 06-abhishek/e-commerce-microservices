import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, index: true },
    price: {
      mrp: { type: Number, required: true },
      sale: { type: Number, required: true },
      discount_percent: { type: Number, default: 0, required: true },
    },
    description: {
      short: { type: String, trim: true },
      long: { type: String, trim: true },
    },
    images: [
      {
        url: { type: String },
        alt: { type: String },
      },
    ],
    status: {
      type: String,
      enum: ["active", "inactive", "out_of_stock"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Product", ProductSchema);
