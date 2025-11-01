import amqp from "amqplib";
import { env } from "./zod";
import logger from "../utils/logger";

let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
  const RABBITMQ_URL = env.RABBITMQ_URL || "amqp://rabbitmq:5672";
  let retries = 5;

  while (retries) {
    try {
      logger.info(`Connecting to RabbitMQ at ${RABBITMQ_URL}...`);
      const connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();

      connection.on("close", () => {
        logger.error("RabbitMQ connection closed! Retrying...");
        channel = null as any;
        setTimeout(connectRabbitMQ, 5000);
      });

      logger.info("RabbitMQ connected successfully.");
      return channel;
    } catch (error: any) {
      retries -= 1;
      logger.error(
        `RabbitMQ connection failed (${error.message}). Retries left: ${retries}`
      );
      if (retries === 0)
        throw new Error(
          "Could not connect to RabbitMQ after multiple attempts."
        );
      await new Promise((res) => setTimeout(res, 5000));
    }
  }
};

export const getChannel = () => {
  if (!channel)
    throw new Error(
      "RabbitMQ channel not initialized. Call connectRabbitMQ() first."
    );
  return channel;
};
