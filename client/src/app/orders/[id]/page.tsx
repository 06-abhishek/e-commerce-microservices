"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useUser } from "@/context/UserContext";

interface Product {
  _id: string;
  name: string;
  images: { url: string; alt: string }[];
  price: { sale: number; mrp: number; discount_percent: number };
}

interface OrderItem {
  _id: string;
  productId: Product;
  qty: number;
  priceAtPurchase: number;
}

interface Order {
  _id: string;
  items: OrderItem[];
  amount: number;
  status: string;
  createdAt: string;
}

export default function OrderDetailsPage() {
  const { user } = useUser();
  const params = useParams();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refundReason, setRefundReason] = useState("");
  const [isRefunding, setIsRefunding] = useState(false);

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_ORDER_SERVICE}/${orderId}`,
        {
          withCredentials: true,
        }
      );
      if (res.data.status) setOrder(res.data.order);
    } catch (err: any) {
      console.error("Fetch order error:", err);
      toast.error(err.response?.data?.message || "Failed to fetch order");
    } finally {
      setLoading(false);
    }
  };

  const requestRefund = async () => {
    if (!refundReason.trim())
      return toast.error("Please enter a refund reason.");
    setIsRefunding(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_ORDER_SERVICE}/${orderId}/refund`,
        { reason: refundReason },
        { withCredentials: true }
      );
      if (res.data.status) {
        toast.success(res.data.message);
        setRefundReason("");
        fetchOrder();
      }
    } catch (err: any) {
      console.error("Refund error:", err);
      toast.error(err.response?.data?.message || "Failed to request refund");
    } finally {
      setIsRefunding(false);
    }
  };

  useEffect(() => {
    if (user && orderId) fetchOrder();
  }, [user, orderId]);

  useEffect(() => {
    console.log(order);
  }, [order]);

  if (!user)
    return <p className="text-center mt-20">Please login to view order.</p>;
  if (loading) return <p className="text-center mt-20">Loading order...</p>;
  if (!order) return <p className="text-center mt-20">Order not found.</p>;

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <h1 className="text-2xl font-bold mb-4">Order Details</h1>

      <div className="border rounded-lg p-4 shadow-sm">
        <p>
          <strong>Order ID:</strong> {order._id}
        </p>
        <p>
          <strong>Status:</strong>{" "}
          <span className="capitalize text-blue-600">
            {order.status.toLowerCase()}
          </span>
        </p>
        <p>
          <strong>Placed on:</strong>{" "}
          {new Date(order.createdAt).toLocaleString()}
        </p>
      </div>

      <div className="space-y-3">
        {order.items.map((item) => (
          <div
            key={item._id}
            className="flex items-center gap-4 border rounded-lg p-3 shadow-sm"
          >
            <Image
              src={
                item.productId?.images?.[0]?.url
                  ? item.productId.images[0].url
                  : "/placeholder.png"
              }
              alt={item.productId?.name || "Product image"}
              width={90}
              height={90}
              className="rounded object-cover"
            />

            <div className="flex-1">
              <p className="font-semibold">
                {item.productId?.name || "Product unavailable"}
              </p>
              <p className="text-gray-600">Qty: {item.qty}</p>
              <p className="text-gray-800">
                ₹{item.priceAtPurchase.toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-xl font-semibold">
        Total Amount: ₹{order.amount.toLocaleString()}
      </p>

      {order.status === "PAID" && (
        <div className="mt-6 border-t pt-4">
          <h2 className="font-semibold text-lg mb-2">Request Refund</h2>
          <textarea
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Enter refund reason..."
            className="w-full border rounded p-2"
          />
          <button
            onClick={requestRefund}
            disabled={isRefunding}
            className="mt-3 px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
          >
            {isRefunding ? "Requesting..." : "Submit Refund Request"}
          </button>
        </div>
      )}
    </div>
  );
}
