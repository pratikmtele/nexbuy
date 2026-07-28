import User from "../models/userModel.js";
import generateToken from "../utils/generateToken.js";
import sendEmail from "../utils/sendMail.js";
import crypto from "crypto";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const registerUser = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    throw new ApiError(400, "Please fill all the required fields");

  const userExists = await User.findOne({ email: email.toLowerCase() });
  if (userExists) throw new ApiError(400, "User already exists");

  const user = await User.create({ name, email, password });

  generateToken(user._id);

  res.status(200).json({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
});

export const loginUser = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res
      .status(400)
      .json({ message: "Please fill all the required fields" });

  const user = await User.findOne({ email }).select("+password");

  if (user && (await user.matchPassword(password))) {
    await generateToken(res, user._id);
    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } else {
    res.status(401);
    throw new ApiError(401, "Invalid email or password");
  }
});

export const logoutUser = (req, res, next) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  res.json({ message: "Logged out successfully" });
};

export const getUserProfile = (req, res, next) => {
  // req.user was attached by the `protect` middleware
  res.json(req.user);
};

export const updateUserProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);

  if (!user) throw new ApiError(404, "User not found");

  user.name = req.body.name || user.name;
  user.email = req.body.email || user.email;

  if (req.body.password) {
    user.password = req.body.password;
  }

  const updatedUser = await user.save();

  res.json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
    role: updatedUser.role,
  });
});

export const forgotPassword = async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
    return res.json({
      message: "If that email is registered, a reset link has been sent.",
    });
  }

  const resetToken = user.generatePasswordResetToken();

  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Nexbuy password reset",
      html: `
          <p>You requested a password reset.</p>
          <p>Click this link to set a new password (valid for 10 minutes):</p>
          <a href="${resetUrl}">${resetUrl}</a>
          <p>If you didn't request this, you can safely ignore this email.</p>
        `,
    });

    res.json({
      message: "If that email is registered, a reset link has been sent.",
    });
  } catch (emailError) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });

    throw new ApiError(500, "Email could not be sent");
  }
};

export const resetPassword = asyncHandler(async (req, res, next) => {
  const hashedToken = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select("+resetPasswordToken +resetPasswordExpire");

  if (!user) throw new ApiError(400, "Reset token is invalid or has expired");

  if (!req.body.password || req.body.password.length < 6)
    throw new ApiError(400, "Password must be at least 6 characters");

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  generateToken(res, user._id);

  res.json({ message: "Password reset successful" });
});
