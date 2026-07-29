import { log } from "console";
import User from "../models/userModel.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getUsers = asyncHandler(async (req, res, next) => {
  const users = await User.find();

  if (!users) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    users,
  });
});

export const addAddress = asyncHandler(async (req, res, next) => {
  const { label, fullName, phone, address, city, postalCode, isDefault } =
    req.body;

  if (!label || !fullName || !phone || !address || !city || !postalCode) {
    throw new ApiError(400, "Please fill all the required fields");
  }

  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // If this address is default, remove default from others
  if (isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  // If it's the first address, make it default automatically
  const newAddress = {
    label: label || "Home",
    fullName,
    phone,
    address,
    city,
    postalCode,
    isDefault: user.addresses.length === 0 ? true : !!isDefault,
  };

  user.addresses.push(newAddress);

  await user.save();

  res.status(201).json({
    success: true,
    message: "Address added successfully",
    addresses: user.addresses,
  });
});

export const getAddresses = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("addresses");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    addresses: user.addresses,
  });
});

export const updateAddress = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { label, fullName, phone, address, city, postalCode, isDefault } =
    req.body;

  const user = await User.findById(req.user._id);

  if (!user) throw new ApiError(404, "User not found");

  const addressToUpdate = user.addresses.id(id);

  if (!addressToUpdate) throw new ApiError(404, "Address not found");

  // If this address is default, remove default from others
  if (isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  addressToUpdate.label = label || addressToUpdate.label;
  addressToUpdate.fullName = fullName || addressToUpdate.fullName;
  addressToUpdate.phone = phone || addressToUpdate.phone;
  addressToUpdate.address = address || addressToUpdate.address;
  addressToUpdate.city = city || addressToUpdate.city;
  addressToUpdate.postalCode = postalCode || addressToUpdate.postalCode;
  addressToUpdate.isDefault =
    isDefault !== undefined ? isDefault : addressToUpdate.isDefault;

  await user.save();

  res.status(200).json({
    success: true,
    message: "Address updated successfully",
    addresses: user.addresses,
  });
});

export const deleteAddress = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!id) throw new ApiError(400, "Address ID is required");

  const user = await User.findById(req.user._id);

  if (!user) throw new ApiError(404, "User not found");

  const address = await user.addresses.id(id);

  if (!address) throw new ApiError(404, "Address not found");

  const wasDefault = address.isDefault;

  address.deleteOne();

  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Address deleted successfully",
    addresses: user.addresses,
  });
});
