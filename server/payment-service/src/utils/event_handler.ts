import Payment from "../models/Payment";

type Event_Handler = (event: any, channel: any, msg: any) => Promise<void>;

export const event_handler: Record<string, Event_Handler> = {
  REFUND_REQUEST: async (event, channel, msg) => {
    const { paymentId, reason } = event.data;

    await Payment.findByIdAndUpdate(paymentId, {
      refund: { requested: true, reason },
    });

    channel.ack(msg);
  },
};
