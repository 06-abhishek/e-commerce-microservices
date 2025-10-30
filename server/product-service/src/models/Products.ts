import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, index: true },

    category: {
      type: String,
      required: true,
      enum: [
        "Electronics",
        "TVs & Appliances",
        "Men",
        "Women",
        "Baby & Kids",
        "Home & Furniture",
        "Sports, Books & More",
      ],
      index: true,
    },

    sub_category: { type: String, required: true, index: true },
    brand: { type: String, required: true, index: true },

    price: {
      mrp: { type: Number, required: true },
      sale: { type: Number, required: true },
      discount_percent: { type: Number, default: 0, required: true },
    },
    stock: { type: Number, default: 0, min: 0 },

    specifications: { type: mongoose.Schema.Types.Mixed, default: {} },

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

    tags: { type: [String], index: true },

    isFeatured: { type: Boolean, default: false, index: true },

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

ProductSchema.index({
  name: "text",
  brand: "text",
  tags: "text",
  "description.short": "text",
});

ProductSchema.index({ category: 1, sub_category: 1 });
ProductSchema.index({ brand: 1, "price.sale": 1 });

export default mongoose.model("Product", ProductSchema);
