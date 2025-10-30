"use client";

import { useState, useEffect } from "react";
import { verifyOtp, sendOtp } from "@/utils/auth";
import { useRouter, useSearchParams } from "next/navigation";

export default function VerifyOtpPage() {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(true);
  const [timer, setTimer] = useState(90);

  const params = useSearchParams();
  const email = params.get("email");
  const purpose = params.get("purpose");
  const router = useRouter();

  // Countdown timer
  useEffect(() => {
    if (resendDisabled && timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    } else if (timer === 0) {
      setResendDisabled(false);
    }
  }, [timer, resendDisabled]);

  const handleVerify = async () => {
    setLoading(true);
    try {
      const res = await verifyOtp({ email, otp, purpose });
      if (res.data.status) {
        if (purpose === "forgot_password")
          router.push(`/auth/reset-password?email=${email}`);
        else router.push("/");
      } else alert(res.data.message);
    } catch (err: any) {
      alert(err.response?.data?.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendDisabled) return;
    setResendDisabled(true);
    setTimer(90);
    try {
      const res = await sendOtp({ email, purpose });
      if (res.data.status) alert("OTP resent successfully!");
      else alert(res.data.message);
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to resend OTP");
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 p-6 border rounded-lg shadow-lg text-center bg-white">
      <h2 className="text-2xl font-bold mb-4">Verify OTP</h2>
      <p className="text-gray-600 mb-4">OTP sent to: {email}</p>
      <input
        type="text"
        placeholder="Enter 6-digit OTP"
        className="p-2 border rounded w-full text-center mb-4"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
      />
      <button
        onClick={handleVerify}
        disabled={loading}
        className="bg-green-600 text-white py-2 rounded w-full hover:bg-green-700"
      >
        {loading ? "Verifying..." : "Verify OTP"}
      </button>

      <div className="mt-4">
        {resendDisabled ? (
          <p className="text-gray-500 text-sm">
            You can resend OTP in {timer}s
          </p>
        ) : (
          <button
            onClick={handleResendOtp}
            className="text-blue-600 font-medium hover:underline"
          >
            Resend OTP
          </button>
        )}
      </div>
    </div>
  );
}
