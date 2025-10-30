import { Response, NextFunction } from "express";
import { Node_Type, Promise_Type } from "../utils/types";
import { get_cache, set_cache } from "../utils/cache";

import Product from "../models/Products";
import { destandardize_keys } from "../utils/keys_standardization";

export const search_products = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { q = "", category, brand, page = 1, limit = 20 } = req.query as any;

    if (!q || String(q).trim().length === 0) {
      return res.status(400).json({
        status: false,
        message: "Search query (q) is required",
      });
    }

    const cacheKey = `search:${q}:${category || "all"}:${
      brand || "all"
    }:${page}:${limit}`;
    const cached = await get_cache(cacheKey);
    if (cached) {
      return res.status(200).json({
        status: true,
        message: "Products fetched (cache)",
        products: cached,
      });
    }

    const filter: any = { status: "active" };
    if (category) filter.category = category;
    if (brand) filter.brand = brand;

    const products = await Product.find({
      ...filter,
      $text: { $search: q },
    })
      .select("name brand price images category sub_category tags isFeatured")
      .sort({ score: { $meta: "textScore" } })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    if (products.length === 0) {
      const regex = new RegExp(q, "i");
      const fuzzy = await Product.find({
        ...filter,
        $or: [
          { name: regex },
          { brand: regex },
          { tags: regex },
          { "description.short": regex },
        ],
      })
        .select("name brand price images category sub_category tags isFeatured")
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .lean();

      return res.status(200).json({
        status: true,
        message: "Products fetched successfully (fuzzy search)",
        products: fuzzy,
      });
    }

    return res.status(200).json({
      status: true,
      message: "Products fetched successfully",
      products,
    });
  } catch (err) {
    next(err);
  }
};

export const get_home_recommendations = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const cacheKey = `home:recommendations`;
    const cached = await get_cache(cacheKey);

    if (cached) {
      return res.status(200).json({
        status: true,
        message: "Recommendations fetched (cache)",
        data: cached,
      });
    }

    const featured = await Product.find({ isFeatured: true, status: "active" })
      .sort({ createdAt: -1 })
      .limit(10)
      .select("name brand price images category sub_category")
      .lean();

    const categories = [
      "Electronics",
      "Men",
      "Women",
      "Home & Furniture",
      "Sports, Books & More",
    ];

    const categoryBlocks: Record<string, any[]> = {};
    for (const cat of categories) {
      const items = await Product.aggregate([
        { $match: { category: cat, status: "active" } },
        { $sample: { size: 8 } },
        { $project: { name: 1, brand: 1, price: 1, images: 1, category: 1 } },
      ]);
      categoryBlocks[cat] = items;
    }

    const trending = await Product.find({ status: "active" })
      .sort({ createdAt: -1 })
      .limit(10)
      .select("name brand price images category sub_category")
      .lean();

    const recommendations = {
      featured,
      trending,
      categories: categoryBlocks,
    };

    await set_cache(cacheKey, recommendations, 600);

    return res.status(200).json({
      status: true,
      message: "Homepage recommendations fetched successfully",
      data: recommendations,
    });
  } catch (err) {
    next(err);
  }
};

export const get_product_by_id = async (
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

    const cacheKey = `product:${id}`;
    const cached = await get_cache(cacheKey);
    if (cached) {
      return res.status(200).json({
        status: true,
        message: "Product fetched (cache)",
        product: cached,
      });
    }

    const product = await Product.findOne({ _id: id })
      .select(
        "name brand price images category sub_category description short specifications stock"
      )
      .lean();

    if (!product) {
      return res.status(404).json({
        status: false,
        message: "Product not found",
      });
    }

    if (product.specifications) {
      product.specifications = destandardize_keys(product.specifications);
    }

    await set_cache(cacheKey, product, 300);

    return res.status(200).json({
      status: true,
      message: "Product fetched successfully",
      product,
    });
  } catch (err) {
    next(err);
  }
};
