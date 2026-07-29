import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies.token;

  if (!token) throw new ApiError(401, "Not authorized, no token");

  const decodedToken = jwt.verify(token, process.env.JWT_TOKEN_SECRET);
  req.user = await User.findById(decodedToken.userId).select("-password");

  if (!req.user) throw new ApiError(401, "User no longer exists");

  next();
});

export const admin = asyncHandler(async (req, res, next) => {
  if (req.user && req.user.role === "admin") next();
  else throw new ApiError(403, "Not authorized as admin");
});
