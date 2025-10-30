type Event_Handler = (event: any, channel: any, msg: any) => Promise<void>;

export const event_handler: Record<string, Event_Handler> = {};
