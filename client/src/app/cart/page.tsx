"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Image from "next/image";
import toast from "react-hot-toast";
import { useUser } from "@/context/UserContext";

interface Product {
  _id: string;
  name: string;
  price: { mrp: number; sale: number; discount_percent: number };
  images: { url: string; alt: string }[];
  status: "active" | "inactive" | "out_of_stock";
}

interface CartItem {
  _id: string;
  qty: number;
  productId: Product;
}

interface Cart {
  _id: string;
  userId: string;
  items: CartItem[];
}

interface Address {
  _id: string;
  name: string;
  mobile: string;
  alternate_mobile?: string;
  pincode: string;
  address: string;
  city: string;
  state: string;
  landmark?: string;
}

export default function CartPage() {
  const { user } = useUser();
  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [addressLoading, setAddressLoading] = useState(true);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [processingOrder, setProcessingOrder] = useState(false);

  const totalPrice = cart
    ? cart.items.reduce(
        (sum, item) => sum + item.qty * item.productId.price.sale,
        0
      )
    : 0;

  // Load Razorpay script
  const loadRazorpay = () =>
    new Promise<boolean>((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as any).Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  // Fetch cart
  const fetchCart = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_CART_SERVICE}`, {
        withCredentials: true,
      });
      setCart(res.data.status ? res.data.cart : null);
    } catch (err: any) {
      console.error("Fetch cart error:", err);
      toast.error("Failed to fetch cart");
    } finally {
      setLoading(false);
    }
  };

  // Fetch user's saved addresses
  const fetchAddresses = async () => {
    setAddressLoading(true);
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_ADDRESS_SERVICE}/`,
        {
          withCredentials: true,
          validateStatus: (status) => status < 500, // handle 404 gracefully
        }
      );

      if (res.status === 200 && res.data.status) {
        setAddresses(res.data.addresses);
      } else {
        // 404 or no addresses found
        setAddresses([]);
      }
    } catch (err) {
      console.error("Failed to fetch addresses:", err);
      setAddresses([]);
    } finally {
      setAddressLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCart();
      fetchAddresses();
    }
  }, [user]);

  // Update item quantity
  const updateQty = async (productId: string, qty: number) => {
    setUpdatingItemId(productId);
    try {
      const res = await axios.patch(
        `${process.env.NEXT_PUBLIC_CART_SERVICE}/${productId}`,
        { qty },
        { withCredentials: true }
      );
      if (res.data.status) setCart(res.data.cart);
      toast.success(res.data.message || "Quantity updated");
    } catch (err: any) {
      console.error("Update qty error:", err);
      toast.error(err.response?.data?.message || "Failed to update quantity");
    } finally {
      setUpdatingItemId(null);
    }
  };

  // Remove item
  const removeItem = async (productId: string) => {
    setUpdatingItemId(productId);
    try {
      const res = await axios.delete(
        `${process.env.NEXT_PUBLIC_CART_SERVICE}/${productId}`,
        { withCredentials: true }
      );
      if (res.data.status) setCart(res.data.cart);
      toast.success(res.data.message || "Item removed");
    } catch (err: any) {
      console.error("Remove item error:", err);
      toast.error(err.response?.data?.message || "Failed to remove item");
    } finally {
      setUpdatingItemId(null);
    }
  };

  // Clear cart
  const clearCart = async () => {
    if (!cart) return;
    setLoading(true);
    try {
      const res = await axios.delete(
        `${process.env.NEXT_PUBLIC_CART_SERVICE}`,
        {
          withCredentials: true,
        }
      );
      if (res.data.status) {
        setCart({ ...cart, items: [] });
        toast.success(res.data.message || "Cart cleared");
      }
    } catch (err: any) {
      console.error("Clear cart error:", err);
      toast.error(err.response?.data?.message || "Failed to clear cart");
    } finally {
      setLoading(false);
    }
  };

  // Checkout
  const handleCheckout = async () => {
    if (!cart || cart.items.length === 0) return;
    if (!selectedAddressId) {
      toast.error("Please select a shipping address before checkout");
      return;
    }

    setProcessingOrder(true);
    try {
      // 1. Create provisional order
      const orderRes = await axios.post(
        `${process.env.NEXT_PUBLIC_ORDER_SERVICE}/provisional`,
        {
          items: cart.items.map((item) => ({
            productId: item.productId._id,
            qty: item.qty,
            priceAtPurchase: item.productId.price.sale,
          })),
          amount: totalPrice,
          shippingAddress: selectedAddressId,
          currency: "INR",
        },
        { withCredentials: true }
      );

      const provisionalOrder = orderRes.data.order;

      // 2. Create Razorpay payment order
      const paymentRes = await axios.post(
        `${process.env.NEXT_PUBLIC_PAYMENT_SERVICE}/create`,
        {
          orderId: provisionalOrder._id,
          amount: provisionalOrder.amount,
          currency: "INR",
        },
        { withCredentials: true }
      );

      const paymentOrder = paymentRes.data.order;
      const paymentId = paymentRes.data.paymentId;

      // 3. Load Razorpay
      const isLoaded = await loadRazorpay();
      if (!isLoaded) {
        toast.error("Failed to load Razorpay SDK.");
        return;
      }

      // 4. Open Razorpay checkout
      const rzp = new (window as any).Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        order_id: paymentOrder.id,
        name: "ShoppyGlobe",
        description: "Order Payment",
        handler: async (response: any) => {
          try {
            await axios.post(
              `${process.env.NEXT_PUBLIC_PAYMENT_SERVICE}/verify`,
              response,
              { withCredentials: true }
            );

            toast.success("Payment successful!");
            fetchCart(); // refresh cart
          } catch (err: any) {
            console.error("Payment verification failed:", err);
            toast.error("Payment verification failed!");
          }
        },
        theme: { color: "#3399cc" },
      });

      rzp.open();
    } catch (err: any) {
      console.error("Checkout failed:", err);
      toast.error("Checkout failed");
    } finally {
      setProcessingOrder(false);
    }
  };

  if (!user)
    return <p className="text-center mt-20">Please login to view your cart</p>;
  if (loading) return <p className="text-center mt-20">Loading cart...</p>;
  if (!cart || cart.items.length === 0)
    return <p className="text-center mt-20">Your cart is empty</p>;

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <h1 className="text-2xl font-bold">Your Cart</h1>

      {/* Address Section */}
      <div className="border p-4 rounded-md">
        <h2 className="text-lg font-semibold mb-3">Select Shipping Address</h2>
        {addressLoading ? (
          <p>Loading addresses...</p>
        ) : addresses.length === 0 ? (
          <p className="text-gray-500">No saved addresses found.</p>
        ) : (
          <div className="space-y-3">
            {addresses.map((addr) => (
              <label
                key={addr._id}
                className={`block border p-3 rounded cursor-pointer ${
                  selectedAddressId === addr._id
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300"
                }`}
              >
                <input
                  type="radio"
                  name="selectedAddress"
                  checked={selectedAddressId === addr._id}
                  onChange={() => setSelectedAddressId(addr._id)}
                  className="mr-2"
                />
                <span className="font-semibold">{addr.name}</span> —{" "}
                {addr.mobile}
                <div className="text-sm text-gray-600 ml-6">
                  {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                </div>
                {addr.landmark && (
                  <div className="text-xs text-gray-500 ml-6">
                    Landmark: {addr.landmark}
                  </div>
                )}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Cart Items */}
      <div className="space-y-4">
        {cart.items.map((item) => (
          <div
            key={item._id}
            className="flex flex-col md:flex-row items-center gap-4 border p-4 rounded"
          >
            <Image
              src={item.productId.images[0]?.url || "/placeholder.png"}
              alt={item.productId.images[0]?.alt || item.productId.name}
              width={120}
              height={120}
              className="object-cover rounded"
            />
            <div className="flex-1 space-y-1">
              <h2 className="text-lg font-semibold">{item.productId.name}</h2>
              <p className="text-gray-600">
                ₹{item.productId.price.sale.toLocaleString()}{" "}
                <span className="line-through text-gray-400 ml-2">
                  ₹{item.productId.price.mrp.toLocaleString()}
                </span>
                <span className="text-green-600 ml-2">
                  {item.productId.price.discount_percent}% off
                </span>
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() =>
                    updateQty(item.productId._id, Math.max(1, item.qty - 1))
                  }
                  disabled={updatingItemId === item.productId._id}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  -
                </button>
                <span className="font-semibold">{item.qty}</span>
                <button
                  onClick={() => updateQty(item.productId._id, item.qty + 1)}
                  disabled={updatingItemId === item.productId._id}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => removeItem(item.productId._id)}
                disabled={updatingItemId === item.productId._id}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Cart Summary + Checkout */}
      <div className="flex justify-between items-center mt-6">
        <p className="text-xl font-semibold">
          Total: ₹{totalPrice.toLocaleString()}
        </p>
        <div className="flex gap-4">
          <button
            onClick={clearCart}
            className="px-6 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Clear Cart
          </button>
          <button
            onClick={handleCheckout}
            disabled={processingOrder}
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
          >
            {processingOrder ? "Processing..." : "Checkout"}
          </button>
        </div>
      </div>
    </div>
  );
}
