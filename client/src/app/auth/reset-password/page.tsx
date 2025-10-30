"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPassword } from "@/utils/auth";

export default function ResetPasswordPage() {
  const router = useRouter();
  const params = useSearchParams();
  const emailParam = params.get("email") || "";

  const [email, setEmail] = useState<string>(emailParam);
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Basic client-side password validation to match backend rules:
  const passwordIsValid = (p: string) => {
    // At least 8 chars, one lower, one upper, one digit, one special
    const re =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;
    return re.test(p);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!email || !email.trim()) {
      setError("Email is required. Please go back to the verification step.");
      return;
    }

    if (!password || !confirmPassword) {
      setError("Please enter password and confirm password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Password and confirm password must match.");
      return;
    }

    if (!passwordIsValid(password)) {
      setError(
        "Password must be at least 8 characters, contain uppercase, lowercase, a number and a special character."
      );
      return;
    }

    setLoading(true);
    try {
      // resetPassword is api.post('/reset_password') in utils/auth
      const res = await resetPassword({
        email,
        password,
        confirm_password: confirmPassword,
      });

      if (res.data?.status) {
        setMessage("Password reset successfully. Redirecting to login...");
        // Small delay so user sees message
        setTimeout(() => router.push("/auth/login"), 1400);
      } else {
        setError(res.data?.message || "Failed to reset password.");
      }
    } catch (err: any) {
      console.error("Reset error:", err);
      // backend validation and other messages surface here
      setError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded-lg shadow-lg bg-white">
      <h2 className="text-2xl font-bold mb-4 text-center">Reset Password</h2>

      <p className="text-sm text-gray-600 mb-4">
        Enter a new password for <span className="font-medium">{email}</span>.
        You must have completed the OTP verification step (we verify using a
        secure server-side cookie).
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Email field is editable so user can change, but it should match verified email */}
        <input
          type="email"
          name="email"
          placeholder="Registered email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />

        <input
          type="password"
          name="password"
          placeholder="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />

        <input
          type="password"
          name="confirm_password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />

        <div className="text-xs text-gray-500">
          Password must be at least 8 characters and include uppercase,
          lowercase, number and special character.
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`${
            loading ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"
          } text-white font-semibold py-2 rounded transition`}
        >
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>

      {message && (
        <div className="mt-4 text-green-600 font-medium text-center">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 text-red-600 font-medium text-center">{error}</div>
      )}
    </div>
  );
}
