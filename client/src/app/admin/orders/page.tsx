"use client";

import { useEffect, useState } from "react";
import { getAllOrders, updateOrderStatus } from "@/utils/adminAPI";
import toast from "react-hot-toast";

const allowedStatuses = ["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await getAllOrders();

      setOrders(res.data.orders || res.data.data || []);
    } catch (err) {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const res = await updateOrderStatus(id, status);
      toast.success(`Order status updated to ${status}`);
      setOrders((prev) =>
        prev.map((o) => (o._id === id ? { ...o, status } : o))
      );
    } catch {
      toast.error("Status update failed");
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) return <p>Loading orders...</p>;

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-6">All Orders</h2>
      <div className="overflow-x-auto bg-white shadow rounded-xl p-4">
        <table className="min-w-full text-sm text-left">
          <thead>
            <tr className="border-b text-gray-700">
              <th>Order ID</th>
              <th>User</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order._id} className="border-b hover:bg-gray-50">
                <td>{order._id}</td>
                <td>{order.userId}</td>
                <td>₹{order.amount}</td>
                <td className="font-semibold">{order.status}</td>
                <td>
                  {order.status !== "REFUNDED" && (
                    <select
                      onChange={(e) =>
                        handleStatusUpdate(order._id, e.target.value)
                      }
                      defaultValue=""
                      className="border rounded p-1"
                    >
                      <option value="" disabled>
                        Update status
                      </option>
                      {allowedStatuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
