import { NextFunction, Response } from "express";
import { Node_Type, Promise_Type } from "../utils/types";
import { get_cache, set_cache, delete_cache } from "../utils/cache";

import Addresses from "../models/Addresses";

export const get_addresses = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user.id;
    const user_addresses_cache_key = `user:addresses:${userId}`;

    let cached_addresses = await get_cache(user_addresses_cache_key);

    if (cached_addresses && cached_addresses !== null) {
      return res.status(200).json({
        status: true,
        message: "Addresses fetched from cache",
        addresses: cached_addresses,
        document_count: cached_addresses.length,
      });
    }

    const addresses = await Addresses.find({ userId }).lean();
    if (!addresses.length) {
      return res
        .status(404)
        .json({ status: false, message: "No address found." });
    }

    await set_cache(user_addresses_cache_key, addresses, 86400);

    return res.status(200).json({
      status: true,
      message: "Addresses fetched from DB",
      addresses,
      document_count: addresses.length,
    });
  } catch (err) {
    next(err);
  }
};

export const new_address = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user.id;
    const {
      name,
      mobile,
      alternate_mobile,
      pincode,
      address,
      city,
      state,
      landmark,
    } = req.body;

    if (!name || !mobile || !pincode || !address || !city || !state) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required." });
    }

    const count_key = `user:addresses:count:${userId}`;
    let count: any = await get_cache(count_key);
    if (!count) {
      count = await Addresses.countDocuments({ userId });
      await set_cache(count_key, count, 3600);
    }
    if (+count >= 5) {
      return res
        .status(400)
        .json({ status: false, message: "Max addresses reached." });
    }

    const new_address: any = await Addresses.create({
      userId,
      name,
      mobile,
      alternate_mobile: alternate_mobile || null,
      pincode,
      address,
      city,
      state,
      landmark: landmark || null,
    });

    const user_addresses_cache_key = `user:addresses:${userId}`;
    await delete_cache(user_addresses_cache_key);

    return res.status(200).json({
      status: true,
      message: "Address added successfully.",
      new_address,
    });
  } catch (err) {
    next(err);
  }
};

export const update_address = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const addressId = req.query.addressId;
    const userId = req.user.id;
    const user_addresses_cache_key = `user:addresses:${userId}`;

    const {
      name,
      mobile,
      alternate_mobile,
      pincode,
      address,
      city,
      state,
      landmark,
    } = req.body;

    if (!addressId) {
      return res
        .status(400)
        .json({ status: false, message: "addressId is required." });
    }

    if (!name || !mobile || !pincode || !address || !city || !state) {
      return res
        .status(400)
        .json({ status: false, message: "All fields are required." });
    }

    const updated_address: any = await Addresses.findOneAndUpdate(
      { _id: addressId, userId },
      {
        name,
        mobile,
        alternate_mobile: alternate_mobile || null,
        pincode,
        address,
        city,
        state,
        landmark: landmark || null,
      },
      { new: true, lean: true }
    );

    if (!updated_address) {
      return res
        .status(404)
        .json({ status: false, message: "Address not found." });
    }

    await delete_cache(user_addresses_cache_key);

    return res.status(200).json({
      status: true,
      message: "Address updated successfully.",
      updated_address,
    });
  } catch (err) {
    next(err);
  }
};

export const delete_address = async (
  req: Node_Type,
  res: Response,
  next: NextFunction
): Promise_Type => {
  try {
    const userId = req.user.id;
    const addressId = req.query.addressId;

    const address = await Addresses.findOneAndDelete({
      _id: addressId,
      userId,
    }).lean();
    if (!address) {
      return res
        .status(404)
        .json({ status: false, message: "Address not found." });
    }

    const user_addresses_cache_key = `user:addresses:${userId}`;
    await delete_cache(user_addresses_cache_key);

    return res.status(200).json({
      status: true,
      message: "Address deleted successfully.",
    });
  } catch (err) {
    next(err);
  }
};
