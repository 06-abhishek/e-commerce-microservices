import { env } from "./zod";

export const services = {
  auth_service: env.AUTH_SERVICE,
  address_service: env.ADDRESS_SERVICE,

  product_service: env.PRODUCT_SERVICE,
  cart_service: env.CART_SERVICE,

  order_service: env.ORDER_SERVICE,
  payment_service: env.PAYMENT_SERVICE,

  notification_service: env.NOTIFICATION_SERVICE,

  review_service: env.REVIEW_SERVICE,
};
