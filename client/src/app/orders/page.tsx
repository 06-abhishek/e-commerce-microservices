"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "@/context/UserContext";

interface Product {
  _id: string;
  name: string;
  images: { url: string; alt: string }[];
  price: { mrp: number; sale: number; discount_percent: number };
}

interface OrderItem {
  _id: string;
  qty: number;
  priceAtPurchase: number;
  productId: Product;
}

interface Order {
  _id: string;
  items: OrderItem[];
  amount: number;
  status: string;
  createdAt: string;
  currency: string;
}

export default function OrdersPage() {
  const { user } = useUser();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_ORDER_SERVICE}/orders`,
        {
          withCredentials: true,
        }
      );
      if (res.data.status) setOrders(res.data.orders);
    } catch (err: any) {
      console.error("Fetch orders error:", err);
      toast.error(err.response?.data?.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);

  if (!user)
    return (
      <p className="text-center mt-20">Please login to view your orders.</p>
    );
  if (loading)
    return <p className="text-center mt-20">Loading your orders...</p>;
  if (orders.length === 0)
    return <p className="text-center mt-20">No orders found.</p>;

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <h1 className="text-2xl font-bold">My Orders</h1>
      <div className="space-y-6">
        {orders.map((order) => (
          <div key={order._id} className="border rounded-lg p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <p>
                <span className="font-semibold">Order ID:</span> {order._id}
              </p>
              <p className="font-semibold capitalize text-sm">
                Status:{" "}
                <span
                  className={
                    order.status === "DELIVERED"
                      ? "text-green-600"
                      : order.status === "REFUNDED"
                      ? "text-red-600"
                      : "text-yellow-600"
                  }
                >
                  {order.status.toLowerCase()}
                </span>
              </p>
            </div>

            <div className="space-y-3">
              {order.items.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center gap-4 border-b pb-2"
                >
                  <Image
                    src={item.productId.images[0]?.url || "/placeholder.png"}
                    alt={item.productId.name}
                    width={70}
                    height={70}
                    className="rounded object-cover"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{item.productId.name}</p>
                    <p className="text-sm text-gray-500">Qty: {item.qty}</p>
                    <p className="text-sm text-gray-700">
                      ₹{item.priceAtPurchase.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center mt-4">
              <p className="font-semibold text-lg">
                Total: ₹{order.amount.toLocaleString()}
              </p>
              <div className="flex gap-4">
                <Link
                  href={`/orders/${order._id}`}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  View Details
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
