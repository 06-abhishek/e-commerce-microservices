import { NextFunction, Response } from "express";
import { Node_Type, Promise_Type } from "../utils/types";

import { upload_images } from "../config/cloudinary";
import { delete_cache } from "../utils/cache";
import { publish_to_queue } from "../utils/message_broker";

import Product from "../models/Products";
import {
  destandardize_keys,
  standardize_keys,
} from "../utils/keys_standardization";

export const create_product = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const {
      name,
      category,
      sub_category,
      brand,
      price,
      stock,
      specifications,
      description,
      tags,
      isFeatured,
      status,
    } = req.body;

    const safeParseJSON = (value: any, fallback: any = {}) => {
      if (!value) return fallback;
      if (typeof value === "object") return value;
      if (typeof value === "string") {
        try {
          return JSON.parse(value);
        } catch {
          return fallback;
        }
      }
      return fallback;
    };

    const parsedPrice = safeParseJSON(price, {});
    const parsedSpecs = safeParseJSON(specifications, {});
    const parsedDesc = safeParseJSON(description, {});
    const parsedTags = safeParseJSON(tags, []);

    const uploadedImages =
      req.files && Array.isArray(req.files) && req.files.length > 0
        ? await upload_images(req.files as Express.Multer.File[])
        : [];

    if (!name || !category || !sub_category || !brand) {
      return res.status(400).json({
        status: false,
        message:
          "Missing required fields: name, category, sub_category, or brand",
      });
    }

    const standardize_specs = standardize_keys(parsedSpecs);

    const product = await Product.create({
      name,
      category,
      sub_category,
      brand,
      price: {
        mrp: parsedPrice.mrp ?? 0,
        sale: parsedPrice.sale ?? 0,
        discount_percent: parsedPrice.discount_percent ?? 0,
      },
      stock: Number(stock) || 0,
      specifications: standardize_specs,
      description: {
        short: parsedDesc.short ?? "",
        long: parsedDesc.long ?? "",
      },
      tags: parsedTags,
      isFeatured: isFeatured === "true" || isFeatured === true,
      status: status || "active",
      images: uploadedImages,
    });

    await delete_cache(`home:recommendations`);

    const message_payload = {
      _id: product?._id,
      name: product?.name,
      price: product?.price,
      description: product?.description,
      images: product?.images,
      status: product?.status,
    };

    await publish_to_queue("PRODUCT_CREATE", message_payload);

    return res.status(201).json({
      status: true,
      message: "Product created successfully",
      product,
    });
  } catch (err: any) {
    console.error("Error creating product:", err);
    next(err);
  }
};

export const get_all_products = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { page = 1, limit = 9, category, brand, q } = req.query as any;

    const filter: any = {};
    if (category) filter.category = category;
    if (brand) filter.brand = brand;
    if (q) filter.$text = { $search: q };

    const products: any = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    if (products.specifications) {
      products.specifications = destandardize_keys(products.specifications);
    }

    for (let p of products) {
      p.specifications = destandardize_keys(p.specifications);
    }

    return res.status(200).json({
      status: true,
      message: "Products fetched successfully",
      products,
    });
  } catch (err: any) {
    next(err);
  }
};

export const update_product = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Product ID is required",
      });
    }

    const existingProduct: any = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({
        status: false,
        message: "Product not found",
      });
    }

    // Utility function to safely parse JSON-like values
    const safeParseJSON = (value: any, fallback: any = {}) => {
      if (!value) return fallback;
      if (typeof value === "object") return value;
      if (typeof value === "string") {
        try {
          return JSON.parse(value);
        } catch {
          return fallback;
        }
      }
      return fallback;
    };

    const {
      name,
      category,
      sub_category,
      brand,
      price,
      stock,
      specifications,
      description,
      tags,
      isFeatured,
      status,
    } = req.body;

    const parsedPrice = safeParseJSON(price, existingProduct.price);
    const parsedSpecs = safeParseJSON(
      specifications,
      existingProduct.specifications
    );
    const parsedDesc = safeParseJSON(description, existingProduct.description);
    const parsedTags = safeParseJSON(tags, existingProduct.tags || []);

    const standardize_specs = standardize_keys(parsedSpecs);

    // Upload new images if provided
    let uploadedImages: any[] = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      uploadedImages = await upload_images(req.files as Express.Multer.File[]);
    }

    // Build update object dynamically (only fields present will update)
    const updateFields: any = {};

    if (name) updateFields.name = name;
    if (category) updateFields.category = category;
    if (sub_category) updateFields.sub_category = sub_category;
    if (brand) updateFields.brand = brand;
    if (price)
      updateFields.price = {
        mrp: parsedPrice.mrp ?? existingProduct.price.mrp,
        sale: parsedPrice.sale ?? existingProduct.price.sale,
        discount_percent:
          parsedPrice.discount_percent ??
          existingProduct.price.discount_percent,
      };
    if (stock !== undefined) updateFields.stock = Number(stock);
    if (specifications)
      updateFields.specifications =
        standardize_specs ?? existingProduct.specifications;
    if (description)
      updateFields.description = {
        short: parsedDesc.short ?? existingProduct.description.short,
        long: parsedDesc.long ?? existingProduct.description.long,
      };
    if (tags) updateFields.tags = parsedTags;
    if (typeof isFeatured !== "undefined")
      updateFields.isFeatured = isFeatured === "true" || isFeatured === true;
    if (status) updateFields.status = status;

    if (uploadedImages.length > 0) {
      updateFields.images = uploadedImages;
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    });

    await Promise.all([
      delete_cache(`product:${id}`),
      delete_cache(`home:recommendations`),
    ]);

    const message_payload = {
      productId: updatedProduct?._id,
      payload: {
        name: updatedProduct?.name,
        price: updatedProduct?.price,
        description: updatedProduct?.description,
        images: updatedProduct?.images,
        status: updatedProduct?.status,
      },
    };

    await publish_to_queue("PRODUCT_UPDATE", message_payload);

    return res.status(200).json({
      status: true,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (err: any) {
    console.error("Error updating product:", err);
    next(err);
  }
};

export const delete_product = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { id } = req.params;

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        status: false,
        message: "Product not found",
      });
    }

    await delete_cache(`product:${id}`);
    await delete_cache(`home:recommendations`);

    const message_payload = { productId: id };
    await publish_to_queue("PRODUCT_DELETE", message_payload);

    return res.status(200).json({
      status: true,
      message: "Product deleted successfully",
      product: deleted,
    });
  } catch (err: any) {
    next(err);
  }
};

// Update product stocks
export const update_inventory = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { id } = req.params;
    const { stock } = req.body;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        status: false,
        message: "Product not found",
      });
    }

    product.stock = stock;
    if (stock === 0) {
      product.status = "out_of_stock";
    }
    if (stock > 0) {
      product.status = "active";
    }
    await product.save();

    await delete_cache(`product:${id}`);
    await delete_cache(`home:recommendations`);

    return res.status(200).json({
      status: true,
      message: "Inventory updated successfully",
      product,
    });
  } catch (err: any) {
    next(err);
  }
};
