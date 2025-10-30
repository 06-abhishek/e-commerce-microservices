"use client";

import { useState } from "react";
import { sendOtp } from "@/utils/auth";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return alert("Please enter your email");

    setLoading(true);
    try {
      // Call backend OTP endpoint
      const res = await sendOtp({ email, purpose: "forgot_password" });
      if (res.data.status) {
        alert(`OTP sent successfully to ${email}`);
        router.push(`/auth/verify-otp?email=${email}&purpose=forgot_password`);
      } else {
        alert(res.data.message || "Failed to send OTP");
      }
    } catch (err: any) {
      alert(
        err.response?.data?.message || "Something went wrong while sending OTP"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg shadow-lg bg-white dark:bg-neutral-900">
      <h2 className="text-2xl font-bold mb-4 text-center">Forgot Password</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-6 text-center">
        Enter your registered email address. We'll send you a One-Time Password
        (OTP) to verify your identity and reset your password.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input
          type="email"
          name="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="submit"
          disabled={loading}
          className={`${
            loading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
          } text-white font-semibold py-2 rounded transition`}
        >
          {loading ? "Sending OTP..." : "Send OTP"}
        </button>
      </form>
    </div>
  );
}
