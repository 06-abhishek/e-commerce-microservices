import Products from "../models/Products";
import Order from "../models/Order";
import mongoose from "mongoose";
import { delete_cache } from "./cache";

type Event_Handler = (event: any, channel: any, msg: any) => Promise<void>;

export const event_handler: Record<string, Event_Handler> = {
  PRODUCT_CREATE: async (event, channel, msg) => {
    const message_payload = event.data;

    const exists = await Products.exists({
      _id: message_payload.productId,
    });

    if (!exists) {
      await Products.insertOne(message_payload);
    }

    channel.ack(msg);
  },

  PRODUCT_UPDATE: async (event, channel, msg) => {
    const message_payload = event.data;

    const productId = new mongoose.Types.ObjectId(message_payload.productId);
    const updated = message_payload.payload;

    await Products.findByIdAndUpdate(productId, updated);

    channel.ack(msg);
  },

  PRODUCT_DELETE: async (event, channel, msg) => {
    const { productId } = event.data;

    const exists = await Products.exists({ _id: productId });

    if (exists) {
      await Products.findByIdAndDelete(productId);
    }

    channel.ack(msg);
  },

  ORDER_PAYMENT_CONFIRMED: async (event, channel, msg) => {
    const { provider, orderId, paymentId, status } = event.data;

    const payload = { status, payment: { provider, status, paymentId } };

    await Order.findByIdAndUpdate(orderId, payload);

    channel.ack(msg);
  },

  ORDER_REFUND_PROCESSED: async (event, channel, msg) => {
    const { orderId, status } = event.data;

    const order: any = await Order.findByIdAndUpdate(orderId, {
      status,
      "payment.status": status,
    });

    const cache_key: string = `user:${order.userId.toString()}:order:${order._id.toString()}`;
    await delete_cache(cache_key);

    channel.ack(msg);
  },
};
