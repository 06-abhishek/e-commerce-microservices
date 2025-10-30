import axios from "axios";

export const adminOrderAPI = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_ORDER_SERVICE}/`,
  withCredentials: true,
});

export const adminPaymentAPI = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_PAYMENT_SERVICE}/`,
  withCredentials: true,
});

// Orders
export const getAllOrders = async () => adminOrderAPI.get("/orders/all_orders");
export const updateOrderStatus = async (id: string, status: string) =>
  adminOrderAPI.patch(`/${id}/status`, { status });

// Payments
export const getAllPayments = async (params?: Record<string, any>) =>
  adminPaymentAPI.get("/admin/all", { params });
export const refundPayment = async (paymentId: string) =>
  adminPaymentAPI.post(`/refund/${paymentId}`);
