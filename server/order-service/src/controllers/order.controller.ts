import mongoose from "mongoose";
import { Node_Type, Promise_Type } from "../utils/types";
import { Response, NextFunction } from "express";

import { set_cache, get_cache, delete_cache } from "../utils/cache";
import { publish_to_queue } from "../utils/message_broker";

import Order from "../models/Order";

export const create_provisional_order = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;
    const { items, amount, shippingAddress, currency } = req.body;

    const order = await Order.create({
      userId: new mongoose.Types.ObjectId(userId),
      items,
      amount,
      currency,
      shippingAddress,
      status: "PENDING",
      events: [{ type: "order.created.provisional", payload: { userId } }],
    });

    await publish_to_queue("ORDER_CREATED", {
      orderId: order._id.toString(),
      userId,
      amount,
      currency,
    });

    return res.status(201).json({ status: true, order });
  } catch (err) {
    next(err);
  }
};

export const list_orders = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 25, status } = req.query;

    const filter: any = { userId: new mongoose.Types.ObjectId(userId) };
    if (status) filter.status = status;

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .populate({
        path: "items.productId",
      })
      .lean();

    return res.json({ status: true, orders });
  } catch (err) {
    next(err);
  }
};

export const get_order = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const orderId = req.params.id;

    const cache_key: string = `user:${req.user.id}:order:${orderId}`;

    const cached = await get_cache(cache_key);
    if (cached) return res.json({ status: true, order: cached });

    const order = await Order.findById(orderId)
      .populate({
        path: "items.productId",
      })
      .lean();

    if (!order)
      return res.status(404).json({ status: false, message: "Not found" });

    await set_cache(cache_key, order, 3600);

    return res.json({ status: true, order });
  } catch (err) {
    next(err);
  }
};

export const refund_order = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const orderId = req.params.id;
    const { reason } = req.body;

    const order = await Order.findById(orderId);
    if (!order)
      return res
        .status(404)
        .json({ status: false, message: "Order not found" });

    order.events.push({ type: "refund.requested", payload: { reason } });
    await order.save();

    await publish_to_queue("REFUND_REQUEST", {
      paymentId: order.payment?.paymentId,
      reason,
    });

    const cache_key: string = `user:${req.user.id}:order:${orderId}`;
    await delete_cache(cache_key);

    return res.json({ status: true, message: "Refund requested" });
  } catch (err) {
    next(err);
  }
};

// Admin ONLY
export const update_order_status = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;

    const allowed = ["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

    if (!allowed.includes(status))
      return res.status(400).json({ status: false, message: "Invalid status" });

    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        status,
        $push: {
          events: { type: "order.status.updated", payload: { status } },
        },
      },
      { new: true }
    )
      .populate({
        path: "items.productId",
      })
      .lean();

    if (!order)
      return res
        .status(404)
        .json({ status: false, message: "Order not found" });

    const cache_key: string = `user:${order.userId.toString()}:order:${orderId}`;
    await set_cache(cache_key, order, 3600);

    return res.json({ status: true, order });
  } catch (err) {
    next(err);
  }
};

// Admin ONLY
export const get_all_orders = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { page = 1, limit = 25, status } = req.query;

    const filter: any = {};
    if (status) filter.status = status;

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .populate({
        path: "items.productId",
      })
      .lean();

    return res.json({ status: true, orders });
  } catch (err) {
    next(err);
  }
};
