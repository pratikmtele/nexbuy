import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export const protect = async (req, res, next) => {
  const token = req.cookies.token;

  if (!token)
    return res.status(401).json({ message: "Not authorized, no token" });

  try {
    const decodedToken = jwt.verify(token, process.env.JWT_TOKEN_SECRET);
    req.user = await User.findById(decodedToken.userId).select("-password");

    if (!req.user)
      return res.status(401).json({ message: "User no longer exists" });

    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized, token failed" });
  }
};

export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({ message: "Not authorized as admin" });
  }
};
