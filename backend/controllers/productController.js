import Product from "../models/productModel.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import cloudinary from "../config/cloudinary.js";
import { uploadImage, deleteImage } from "../utils/cloudinaryImage.js";

export const getProducts = asyncHandler(async (req, res, next) => {
  const products = await Product.find();
  res.json(products);
});

export const getProductById = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  res.json(product);
});

export const createProduct = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    throw new ApiError(400, "No image file provided");
  }

  const result = await uploadImage(req.file.buffer, "nexbuy/products");

  res.status(200).json({
    success: true,
    message: "Image uploaded successfully",

    image: {
      url: result.secure_url,
      publicId: result.public_id,
    },
  });
});
