import { Response, NextFunction } from "express";
import mongoose from "mongoose";

import { publish_to_queue } from "../utils/message_broker";
import { set_cache, get_cache, delete_cache } from "../utils/cache";
import { Node_Type, Promise_Type } from "../utils/types";

import Review from "../models/Review";
import { upload_images } from "../config/cloudinary";

export const create_review = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;
    const { productId, rating, title, comment } = req.body;

    const exists: any = await Review.exists({ productId, userId });

    console.log(exists);

    if (exists) {
      return res.status(400).json({
        status: false,
        message: "You already reviewed this product.",
      });
    }

    const uploadedImages =
      req.files && Array.isArray(req.files) && req.files.length > 0
        ? await upload_images(req.files as Express.Multer.File[])
        : [];

    const review = await Review.create({
      productId: new mongoose.Types.ObjectId(productId),
      userId: new mongoose.Types.ObjectId(userId),
      rating,
      title,
      comment,
      images: uploadedImages,
      events: [{ type: "review.created", payload: { rating } }],
    });

    await publish_to_queue("REVIEW_CREATED", {
      productId,
      rating,
    });

    await delete_cache(`user:${userId}:reviews`);

    return res.status(201).json({ status: true, review });
  } catch (err: any) {
    next(err);
  }
};

export const list_reviews = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { productId } = req.params;

    const reviews = await Review.find({ productId }).lean();

    return res.json({ status: true, reviews });
  } catch (err) {
    next(err);
  }
};

export const get_user_reviews = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user!.id;
    const cacheKey = `user:${userId}:reviews`;

    const cached = await get_cache(cacheKey);
    if (cached)
      return res.json({
        message: "Review fetched from Cache",
        status: true,
        review: cached,
      });

    const review = await Review.find({ userId }).populate("productId").lean();

    if (!review)
      return res.status(404).json({ status: false, message: "Not found" });

    await set_cache(cacheKey, review, 3600);

    return res.json({
      message: "Review fetched from DB",
      status: true,
      review,
    });
  } catch (err) {
    next(err);
  }
};

export const delete_review = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const reviewId = req.params.id;
    const userId = req.user.id;

    const review = await Review.findOneAndDelete({
      _id: reviewId,
      userId,
    });

    if (!review)
      return res
        .status(404)
        .json({ status: false, message: "Review not found" });

    await publish_to_queue("REVIEW_DELETED", {
      productId: review.productId.toString(),
      rating: review.rating,
    });

    await delete_cache(`user:${userId}:reviews`);

    return res.json({ status: true, message: "Review deleted" });
  } catch (err) {
    next(err);
  }
};

export const vote_review_helpful = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const reviewId = req.params.id;
    const userId = req.user.id;
    const { vote } = req.body; // "up" | "down" | "remove"

    const review: any = await Review.findById(reviewId);
    if (!review)
      return res
        .status(404)
        .json({ status: false, message: "Review not found" });

    const existingVote = review.voters.find(
      (v: any) => v.userId.toString() === userId
    );

    if (existingVote) {
      if (existingVote.vote === "up") review.helpful.up--;
      if (existingVote.vote === "down") review.helpful.down--;

      if (vote === "remove") {
        review.voters = review.voters.filter(
          (v: any) => v.userId.toString() !== userId
        );
      } else {
        existingVote.vote = vote;
        if (vote === "up") review.helpful.up++;
        else if (vote === "down") review.helpful.down++;
      }
    } else if (vote !== "remove") {
      review.voters.push({ userId, vote });
      if (vote === "up") review.helpful.up++;
      else if (vote === "down") review.helpful.down++;
    }

    review.events.push({
      type: "review.helpful.voted",
      payload: { userId, vote },
    });

    await review.save();

    await publish_to_queue("REVIEW_HELPFUL_VOTE", {
      reviewId,
      userId,
      vote,
    });

    await delete_cache(`user:${userId}:reviews`);

    return res.json({
      status: true,
      helpful: review.helpful,
      message: `Vote recorded (${vote})`,
    });
  } catch (err) {
    next(err);
  }
};
