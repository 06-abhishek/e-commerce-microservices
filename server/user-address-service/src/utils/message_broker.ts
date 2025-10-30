import { connectRabbitMQ, getChannel } from "../config/rabbitmq";
import { event_handler } from "./event_handler";
import logger from "./logger";

export const publish_to_queue = async (event: string, changes: any) => {
  try {
    const channel = getChannel();

    const exchange = "user.exchange";
    await channel.assertExchange(exchange, "fanout", { durable: true });

    const event_payload = {
      event: event,
      data: changes,
    };

    channel.publish(exchange, "", Buffer.from(JSON.stringify(event_payload)));

    logger.info(`${event} event sent successfully.`);
  } catch (err) {
    logger.error(`Publish ${event} event failed.`, err);
  }
};

export const subscribe_to_queue = async () => {
  try {
    const channel = await connectRabbitMQ();

    const exchange = "user.exchange";
    await channel.assertExchange(exchange, "fanout", { durable: true });

    const q = await channel.assertQueue("user-address-service-queue", {
      durable: true,
    });

    await channel.bindQueue(q.queue, exchange, "");

    channel.consume(q.queue, async (msg) => {
      if (!msg) return;

      try {
        const event = JSON.parse(msg.content.toString());

        const handler = event_handler[event.event];

        logger.info(`${event.event} event recieved successfully.`);

        if (handler) {
          await handler(event, channel, msg);
        } else {
          logger.warn(`No handler for event: ${event.event}`);
          channel.ack(msg); // Don't leave unhandled msgs hanging
        }
      } catch (err) {
        logger.error("Recieving event failed", err);
        channel.nack(msg, false, false);
      }
    });
  } catch (err) {
    logger.error("Subscribing event failed", err);
  }
};
