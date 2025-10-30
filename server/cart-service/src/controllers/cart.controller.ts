import mongoose from "mongoose";
import { NextFunction, Response } from "express";
import { Node_Type, Promise_Type } from "../utils/types";

import {
  get_cart_from_redis,
  save_cart_to_redis,
  delete_cart_from_redis,
} from "../utils/cache";

import Cart from "../models/Cart";
import Product from "../models/Products";

export const get_item_from_cart = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;

    const cache_key: string = `user:cart:${userId}`;
    const cached = await get_cart_from_redis(cache_key);

    if (cached && cached.items.length !== 0) {
      return res.status(200).json({
        status: true,
        message: "Cart fetched successfully (Redis)",
        cart: cached,
      });
    }

    const cart: any = await Cart.findOne({ userId })
      .populate({
        path: "items.productId",
        select: "name price images status",
      })
      .lean();

    await save_cart_to_redis(cache_key, cart);

    return res.status(200).json({
      status: true,
      message: "Cart fetched successfully (DB)",
      cart,
    });
  } catch (err: any) {
    next(err);
  }
};

export const add_item_to_cart = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;
    const { productId, qty } = req.body;

    if (!productId || !qty)
      return res.status(400).json({ status: false, message: "Invalid input" });

    const productExists = await Product.exists({
      _id: productId,
      status: "active",
    });

    if (!productExists)
      return res
        .status(404)
        .json({ status: false, message: "Product not found" });

    const updated = await Cart.findOneAndUpdate(
      { userId, "items.productId": new mongoose.Types.ObjectId(productId) },
      { $set: { "items.$.qty": qty } },
      { new: true }
    ).lean();

    let message: string = "Item updated successfully";

    if (!updated) {
      await Cart.findOneAndUpdate(
        { userId },
        {
          $push: {
            items: { productId: new mongoose.Types.ObjectId(productId), qty },
          },
        },
        { new: true, upsert: true }
      );

      message = "Item added successfully";
    }

    const cart: any = await Cart.findOne({ userId })
      .populate({
        path: "items.productId",
        select: "name price images status",
      })
      .lean();

    const cache_key: string = `user:cart:${userId}`;
    await save_cart_to_redis(cache_key, cart);

    return res.status(200).json({
      status: true,
      message,
      cart,
    });
  } catch (err: any) {
    next(err);
  }
};

export const update_item_qty = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;
    const { qty } = req.body;
    const { productId } = req.params;

    if (!productId || qty <= 0)
      return res
        .status(400)
        .json({ status: false, message: "Invalid quantity" });

    const cart: any = await Cart.findOneAndUpdate(
      { userId, "items.productId": new mongoose.Types.ObjectId(productId) },
      { $set: { "items.$.qty": qty } },
      { new: true }
    )
      .populate({
        path: "items.productId",
        select: "name price images status",
      })
      .lean();

    if (!cart)
      return res
        .status(404)
        .json({ status: false, message: "Item not found in cart" });

    const cache_key: string = `user:cart:${userId}`;
    await save_cart_to_redis(cache_key, cart);

    return res.status(200).json({
      status: true,
      message: "Cart item quantity updated",
      cart,
    });
  } catch (err: any) {
    next(err);
  }
};

export const remove_item_from_cart = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;
    const { productId } = req.params;

    const updatedCart: any = await Cart.findOneAndUpdate(
      { userId },
      {
        $pull: { items: { productId: new mongoose.Types.ObjectId(productId) } },
      },
      { new: true }
    )
      .populate({
        path: "items.productId",
        select: "name price images status",
      })
      .lean();

    const cache_key: string = `user:cart:${userId}`;
    await save_cart_to_redis(cache_key, updatedCart);

    return res.status(200).json({
      status: true,
      message: "Item removed successfully",
      cart: updatedCart,
    });
  } catch (err: any) {
    next(err);
  }
};

export const clear_cart = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;

    await Cart.findOneAndUpdate({ userId }, { $set: { items: [] } });

    const cache_key: string = `user:cart:${userId}`;
    await delete_cart_from_redis(cache_key);

    return res.status(200).json({
      status: true,
      message: "Cart cleared successfully",
    });
  } catch (err: any) {
    next(err);
  }
};
