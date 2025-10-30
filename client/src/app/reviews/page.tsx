"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";

interface Product {
  _id: string;
  name: string;
  images?: { url: string; alt?: string }[];
  price?: { mrp: number; sale: number; discount_percent: number };
}

interface Review {
  _id: string;
  productId: Product;
  rating: number;
  title?: string;
  comment?: string;
  helpful: { up: number; down: number };
  voters?: { userId: string; vote: "up" | "down" }[];
  createdAt: string;
}

interface User {
  id: string;
  name: string;
}

export default function UserReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // ✅ Mock user (replace with your auth context / session)
  useEffect(() => {
    setUser({ id: "user123", name: "Abhishek" }); // example only
  }, []);

  // 🔹 Fetch user reviews
  const fetchUserReviews = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_REVIEW_SERVICE}/user_reviews`,
        { withCredentials: true }
      );

      if (res.data.status) {
        setReviews(res.data.review);
      } else toast.error("Failed to fetch reviews");
    } catch (err) {
      console.error(err);
      toast.error("Error fetching reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchUserReviews();
  }, [user]);

  // 🔹 Delete review
  const handleDelete = async (reviewId: string) => {
    if (!confirm("Delete this review permanently?")) return;

    try {
      const res = await axios.delete(
        `${process.env.NEXT_PUBLIC_REVIEW_SERVICE}/${reviewId}`,
        { withCredentials: true }
      );

      if (res.data.status) {
        toast.success("Review deleted");
        setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      } else toast.error(res.data.message || "Failed to delete");
    } catch (err) {
      toast.error("Error deleting review");
    }
  };

  // 🔹 Vote helpful
  const handleVote = async (
    reviewId: string,
    vote: "up" | "down" | "remove"
  ) => {
    if (!user) return toast.error("Login to vote");

    try {
      const res = await axios.patch(
        `${process.env.NEXT_PUBLIC_REVIEW_SERVICE}/helpful/${reviewId}`,
        { vote },
        { withCredentials: true }
      );

      if (res.data.status) {
        toast.success(
          vote === "remove"
            ? "Vote removed"
            : `Marked as ${vote === "up" ? "helpful" : "not helpful"}`
        );

        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId
              ? {
                  ...r,
                  helpful: res.data.helpful,
                  voters:
                    vote === "remove"
                      ? r.voters?.filter((v) => v.userId !== user.id)
                      : [
                          ...(r.voters?.filter((v) => v.userId !== user.id) ||
                            []),
                          { userId: user.id, vote },
                        ],
                }
              : r
          )
        );
      }
    } catch (err) {
      toast.error("Error submitting vote");
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      <h1 className="text-2xl font-bold mb-6">🧾 My Reviews</h1>

      {loading && <p>Loading reviews...</p>}
      {!loading && reviews.length === 0 && (
        <p className="text-gray-600">You haven’t written any reviews yet.</p>
      )}

      {reviews.map((review) => {
        const userVote = review.voters?.find(
          (v) => v.userId === user?.id
        )?.vote;

        return (
          <div
            key={review._id}
            className="border rounded-lg p-4 shadow-sm hover:shadow-md transition"
          >
            {/* Product Info */}
            <div className="flex items-start gap-3">
              {review.productId?.images?.[0]?.url && (
                <img
                  src={review.productId.images[0].url}
                  alt={review.productId.images[0].alt || ""}
                  className="w-20 h-20 object-cover rounded"
                />
              )}
              <div>
                <h3 className="font-semibold text-lg">
                  {review.productId?.name || "Unknown Product"}
                </h3>
                <p className="text-sm text-gray-500">
                  ⭐ {review.rating} / 5 &nbsp;·&nbsp;{" "}
                  {new Date(review.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Review Text */}
            <div className="mt-3">
              {review.title && (
                <h4 className="font-medium text-base mb-1">{review.title}</h4>
              )}
              <p className="text-gray-700 text-sm">{review.comment}</p>
            </div>

            {/* Helpful + Delete Controls */}
            <div className="flex items-center gap-4 mt-4">
              {!userVote ? (
                <>
                  <button
                    onClick={() => handleVote(review._id, "up")}
                    className="text-green-600 hover:underline text-sm"
                  >
                    👍 Helpful ({review.helpful.up})
                  </button>
                  <button
                    onClick={() => handleVote(review._id, "down")}
                    className="text-red-600 hover:underline text-sm"
                  >
                    👎 Not Helpful ({review.helpful.down})
                  </button>
                </>
              ) : (
                <button
                  onClick={() => handleVote(review._id, "remove")}
                  className="text-gray-500 text-sm hover:underline"
                >
                  Undo {userVote === "up" ? "👍" : "👎"} (
                  {review.helpful[userVote]})
                </button>
              )}

              <button
                onClick={() => handleDelete(review._id)}
                className="ml-auto text-sm text-red-500 hover:underline"
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
