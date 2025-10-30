import { send_email } from "./send_email";

type Event_Handler = (event: any, channel: any, msg: any) => Promise<void>;

export const event_handler: Record<string, Event_Handler> = {
  // 1️⃣ Account creation
  ACCOUNT_CREATED: async (event, channel, msg) => {
    const { email, name } = event.data;

    const subject = `Welcome to ShoppyGlobe, ${name}!`;
    const message = `
Hi ${name},

Your account has been successfully created on ShoppyGlobe! 🎉

You can now log in and start exploring our amazing products.

If you didn’t create this account, please contact our support immediately.

Thanks,
The ShoppyGlobe Team
    `;

    await send_email(email, subject, message, "Account creation");
    channel.ack(msg);
  },

  // 2️⃣ Login notification
  LOGIN_NOTIFICATION: async (event, channel, msg) => {
    const { email, name, login_time, device_info } = event.data;

    const subject = `New Login Alert for Your ShoppyGlobe Account`;
    const message = `
Hi ${name},

We noticed a login to your ShoppyGlobe account.

Date & Time: ${login_time}
Device/IP: ${device_info}

If this was you, no action is required.
If this wasn’t you, please secure your account immediately by changing your password.

Stay safe,
The ShoppyGlobe Team
    `;

    await send_email(email, subject, message, "Login notification");
    channel.ack(msg);
  },

  // 3️⃣ Password reset
  PASSWORD_RESET: async (event, channel, msg) => {
    const { email, name, reset_link } = event.data;

    const subject = `Password Reset Request for Your ShoppyGlobe Account`;
    const message = `
Hi ${name},

We received a request to reset your password.  

Click the link below to reset it (valid for 30 minutes):  
${reset_link}

If you didn’t request a password reset, please ignore this email or contact support.

Thanks,
The ShoppyGlobe Team
    `;

    await send_email(email, subject, message, "Password reset");
    channel.ack(msg);
  },

  // 4️⃣ Payment done
  PAYMENT_DONE: async (event, channel, msg) => {
    const { email, name, orderId, amount, payment_method, order_link } =
      event.data;

    const subject = `Payment Successful for Your Order #${orderId}`;
    const message = `
Hi ${name},

Thank you for your payment! 💳

Order ID: ${orderId}
Amount: ₹${amount}
Payment Method: ${payment_method}

Your order is now confirmed and will be processed shortly.

You can track your order status here: ${order_link}

Thanks for shopping with us,
The ShoppyGlobe Team
    `;

    await send_email(email, subject, message, "Payment confirmation");
    channel.ack(msg);
  },

  // 5️⃣ Refund confirmed
  REFUND_DONE: async (event, channel, msg) => {
    const {
      email,
      name,
      orderId,
      amount,
      payment_method,
      refund_transaction_id,
    } = event.data;

    const subject = `Refund Processed for Your Order #${orderId}`;
    const message = `
Hi ${name},

Your refund for Order #${orderId} has been successfully processed.

Refund Amount: ₹${amount}
Payment Method: ${payment_method}
Transaction ID: ${refund_transaction_id}

It may take 3-5 business days for the amount to reflect in your account depending on your bank.

Thanks for your patience,
The ShoppyGlobe Team
    `;

    await send_email(email, subject, message, "Refund confirmation");
    channel.ack(msg);
  },

  // 6️⃣ Order status change
  ORDER_STATUS_UPDATE: async (event, channel, msg) => {
    const {
      email,
      name,
      orderId,
      status,
      order_link,
      tracking_link,
      feedback_link,
      amount,
      refund_transaction_id,
    } = event.data;

    let subject = `Update on Your Order #${orderId} – ${status}`;
    let message = `Hi ${name},\n\n`;

    switch (status) {
      case "PENDING":
        message += `
Your order #${orderId} has been created and is pending payment.

Please complete the payment to confirm your order.

Track your order here: ${order_link}
        `;
        break;
      case "PAID":
        message += `
We’ve received your payment for order #${orderId}. ✅
Your order is now confirmed and will be prepared for shipment.

Track your order here: ${order_link}
        `;
        break;
      case "CONFIRMED":
      case "PACKED":
        message += `
Good news! Your order #${orderId} is now ${status} and will be shipped soon.

Track your order here: ${order_link}
        `;
        break;
      case "SHIPPED":
        message += `
Your order #${orderId} has been shipped! 🚚
You can track your shipment here: ${tracking_link}

Thank you for shopping with us.
        `;
        break;
      case "DELIVERED":
        message += `
Your order #${orderId} has been delivered! 🎉
We hope you enjoy your purchase.

Please share your feedback: ${feedback_link}
        `;
        break;
      case "CANCELLED":
        message += `
Your order #${orderId} has been cancelled.

If payment was made, a refund will be processed shortly.
        `;
        break;
      case "REFUNDED":
        message += `
Your refund for order #${orderId} has been successfully completed.

Refund Amount: ₹${amount}
Transaction ID: ${refund_transaction_id}
        `;
        break;
      default:
        message += `Status of your order #${orderId} has been updated to ${status}.`;
    }

    message += `\n\nThanks,\nThe ShoppyGlobe Team`;

    await send_email(email, subject, message, "Order status update");
    channel.ack(msg);
  },
};
