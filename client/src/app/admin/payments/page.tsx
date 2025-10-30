"use client";

import { useEffect, useState } from "react";
import { getAllPayments, refundPayment } from "@/utils/adminAPI";
import toast from "react-hot-toast";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showRefundsOnly, setShowRefundsOnly] = useState(false);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await getAllPayments({
        refundRequested: showRefundsOnly ? "true" : undefined,
      });
      setPayments(res.data.data || []);
    } catch (err) {
      toast.error("Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (paymentId: string) => {
    try {
      await refundPayment(paymentId);
      toast.success("Refund processed");
      fetchPayments();
    } catch {
      toast.error("Refund failed");
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [showRefundsOnly]);

  if (loading) return <p>Loading payments...</p>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold">Payments</h2>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showRefundsOnly}
            onChange={(e) => setShowRefundsOnly(e.target.checked)}
          />
          Show Refund Requests
        </label>
      </div>

      <div className="overflow-x-auto bg-white shadow rounded-xl p-4">
        <table className="min-w-full text-sm text-left">
          <thead>
            <tr className="border-b text-gray-700">
              <th>Payment ID</th>
              <th>Order ID</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Refund</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p._id} className="border-b hover:bg-gray-50">
                <td>{p._id}</td>
                <td>{p.orderId}</td>
                <td>₹{p.amount}</td>
                <td>{p.status}</td>
                <td>
                  {p.refund?.requested && p.status === "paid" ? (
                    <button onClick={() => handleRefund(p._id)} className="sm">
                      Process Refund
                    </button>
                  ) : (
                    <span className="text-gray-500 text-xs">—</span>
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
