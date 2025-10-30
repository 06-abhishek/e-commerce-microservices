import mongoose from "mongoose";
import Products from "../models/Products";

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
};
