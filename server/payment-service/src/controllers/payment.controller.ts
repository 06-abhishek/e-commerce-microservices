import { Response, NextFunction } from "express";
import { Node_Type, Promise_Type } from "../utils/types";

import { razorpay } from "../config/razorpay";
import { verifySignature } from "../utils/verifySignature";
import { publish_to_queue } from "../utils/message_broker";

import Payment from "../models/Payment";

export const create_order = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { amount, currency = "INR", orderId } = req.body;
    const userId = req.user!.id;

    const options = {
      amount: amount * 100,
      currency,
      receipt: `rcpt_${Date.now()}`,
    };

    const razorpayOrder = await razorpay.orders.create(options);

    const payment = await Payment.create({
      orderId,
      userId,
      razorpayOrderId: razorpayOrder.id,
      amount,
      currency,
      status: "created",
    });

    return res.status(200).json({
      status: true,
      message: "Payment order created",
      order: razorpayOrder,
      paymentId: payment._id,
    });
  } catch (err: any) {
    next(err);
  }
};

export const verify_payment = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const isValid = verifySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid)
      return res
        .status(400)
        .json({ status: false, message: "Invalid signature" });

    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        $set: {
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          status: "paid",
        },
      },
      { new: true }
    );

    await publish_to_queue("ORDER_PAYMENT_CONFIRMED", {
      provider: "razorpay",
      orderId: payment?.orderId,
      paymentId: payment?._id,
      status: "PAID",
    });

    return res.status(200).json({
      status: true,
      message: "Payment verified successfully",
      payment,
    });
  } catch (err: any) {
    next(err);
  }
};

export const refund_requests = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const requests = await Payment.find({ "refund.requested": true })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      status: true,
      message: "Refund requests fetched",
      requests,
    });
  } catch (err: any) {
    next(err);
  }
};

export const refund_payment = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const { paymentId } = req.params;
    const payment: any = await Payment.findById(paymentId);

    if (
      !payment ||
      payment.status !== "paid" ||
      !payment.refund ||
      !payment.refund.requested
    )
      return res
        .status(400)
        .json({ status: false, message: "Invalid payment" });

    const options = { amount: payment.amount };

    const refund = await razorpay.payments.refund(
      payment.razorpayPaymentId!,
      options
    );

    payment.status = "refunded";
    await payment.save();

    await publish_to_queue("ORDER_REFUND_PROCESSED", {
      orderId: payment.orderId,
      status: "REFUNDED",
    });

    return res.status(200).json({
      status: true,
      message: "Refund processed successfully",
      refund,
    });
  } catch (err: any) {
    next(err);
  }
};

export const get_all_payments = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const {
      status,
      page = 1,
      limit = 20,
      sortOrder = "desc",
      startDate,
      endDate,
      refundRequested,
    } = req.query as any;

    const filters: Record<string, any> = {};

    if (status) {
      if (!["created", "paid", "failed", "refunded"].includes(status)) {
        return res.status(400).json({
          status: false,
          message:
            "Invalid status. Must be one of: created, paid, failed, refunded",
        });
      }
      filters.status = status;
    }

    if (refundRequested === "true") {
      filters["refund.requested"] = true;
      filters["status"] = "paid";
    }

    if (startDate || endDate) {
      filters.createdAt = {};
      if (startDate) filters.createdAt.$gte = new Date(startDate);
      if (endDate) filters.createdAt.$lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const sortOptions: Record<string, 1 | -1> = {
      createdAt: sortOrder === "asc" ? 1 : -1,
    };

    const pipeline: any[] = [
      { $match: filters },
      { $sort: sortOptions },
      { $skip: skip },
      { $limit: Number(limit) },
    ];

    const [payments, total] = await Promise.all([
      Payment.aggregate(pipeline),
      Payment.countDocuments(filters),
    ]);

    return res.status(200).json({
      status: true,
      message: "Payments fetched successfully",
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
      data: payments,
    });
  } catch (err: any) {
    next(err);
  }
};
