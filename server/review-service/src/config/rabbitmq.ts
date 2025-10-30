import amqp from "amqplib";
import { env } from "./zod";
import logger from "../utils/logger";

let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(
      env.RABBITMQ_URL || "amqp://localhost"
    );
    channel = await connection.createChannel();

    logger.info("RabbitMQ connected successfully.");

    return channel;
  } catch (error) {
    logger.error("RabbitMQ connection error:", error);
    throw error;
  }
};

export const getChannel = () => {
  if (!channel) {
    throw new Error(
      "RabbitMQ channel not initialized. Call connectRabbitMQ() first."
    );
  }

  return channel;
};
