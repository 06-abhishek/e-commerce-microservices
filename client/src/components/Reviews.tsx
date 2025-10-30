"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";

interface Review {
  _id: string;
  userId: { _id: string; name: string; avatar?: string };
  rating: number;
  title?: string;
  comment?: string;
  helpful: { up: number; down: number };
  voters?: { userId: string; vote: "up" | "down" }[];
  createdAt: string;
}

interface Props {
  productId: string;
  user: any;
}

export default function Reviews({ productId, user }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch all reviews
  const fetchReviews = async () => {
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_REVIEW_SERVICE}/list_reviews/${productId}`,
        { withCredentials: true }
      );
      if (res.data.status) {
        setReviews(res.data.reviews);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load reviews");
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  // Submit a new review
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.verified) return toast.error("Please login to review");

    try {
      setLoading(true);
      const payload = { productId, rating, title, comment };
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_REVIEW_SERVICE}`,
        payload,
        { withCredentials: true }
      );

      if (res.data.status) {
        toast.success("Review added successfully!");
        setTitle("");
        setComment("");
        setRating(5);
        fetchReviews();
      } else toast.error(res.data.message || "Failed to add review");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Error adding review");
    } finally {
      setLoading(false);
    }
  };

  // Handle helpful vote (up, down, or remove)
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

  // Delete review
  const handleDelete = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      const res = await axios.delete(
        `${process.env.NEXT_PUBLIC_REVIEW_SERVICE}/${reviewId}`,
        { withCredentials: true }
      );
      if (res.data.status) {
        toast.success("Review deleted");
        setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      } else toast.error(res.data.message || "Failed to delete review");
    } catch (err) {
      toast.error("Error deleting review");
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Review Form */}
      {user && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 border p-4 rounded-lg"
        >
          <h3 className="font-semibold text-lg">Write a Review</h3>

          <div>
            <label className="block text-sm font-medium">Rating:</label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="border rounded px-2 py-1"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Star{r > 1 && "s"}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="Review title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border w-full rounded px-3 py-2"
          />
          <textarea
            placeholder="Write your comments..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="border w-full rounded px-3 py-2 h-24"
          />

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      )}

      {/* Show Reviews */}
      <div>
        {reviews.length === 0 ? (
          <p className="text-gray-600">No reviews yet.</p>
        ) : (
          reviews.map((r) => {
            const userVote = r.voters?.find((v) => v.userId === user?.id)?.vote;

            return (
              <div key={r._id} className="border-b py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold">{r.title || "Untitled"}</h4>
                    <p className="text-yellow-500 text-sm">
                      {"⭐".repeat(r.rating)}
                    </p>
                  </div>
                  <p className="text-xs text-gray-500">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <p className="text-gray-700 mt-1">{r.comment}</p>

                <div className="flex items-center gap-3 mt-2">
                  {/* Helpful Voting */}
                  {!userVote && (
                    <>
                      <button
                        onClick={() => handleVote(r._id, "up")}
                        className="text-green-600 text-sm hover:underline"
                      >
                        👍 Helpful ({r.helpful.up})
                      </button>
                      <button
                        onClick={() => handleVote(r._id, "down")}
                        className="text-red-600 text-sm hover:underline"
                      >
                        👎 Not Helpful ({r.helpful.down})
                      </button>
                    </>
                  )}

                  {userVote && (
                    <button
                      onClick={() => handleVote(r._id, "remove")}
                      className="text-gray-500 text-sm hover:underline"
                    >
                      Undo {userVote === "up" ? "👍" : "👎"} (
                      {r.helpful[userVote]})
                    </button>
                  )}

                  {/* Delete Review (only for the owner) */}
                  {user && user.id === r.userId && (
                    <button
                      onClick={() => handleDelete(r._id)}
                      className="text-sm text-red-500 hover:underline ml-auto"
                    >
                      🗑️ Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
