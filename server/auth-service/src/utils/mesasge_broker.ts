import { getChannel } from "../config/rabbitmq";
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
  } catch (error) {
    logger.error(`Publish ${event} event failed.`, error);
  }
};
