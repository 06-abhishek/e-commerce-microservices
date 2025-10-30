"use client";

import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-64 bg-white shadow-lg p-4">
        <h1 className="text-xl font-bold mb-4 text-center">Admin Dashboard</h1>
        <nav className="space-y-2">
          <Link
            href="/admin/orders"
            className="block p-2 hover:bg-gray-100 rounded"
          >
            Orders
          </Link>
          <Link
            href="/admin/payments"
            className="block p-2 hover:bg-gray-100 rounded"
          >
            Payments
          </Link>
          <Link
            href="/admin/products"
            className="block p-2 hover:bg-gray-100 rounded"
          >
            Products
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
