import mongoose from "mongoose";
import Product from "../models/productModel.js";
import Category from "../models/categoryModel.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { uploadImage, deleteImage } from "../utils/cloudinaryImage.js";
import createSlug from "../utils/slug.js";

// ============================================================
// GET ALL PRODUCTS
// ============================================================

export const getProducts = asyncHandler(async (req, res) => {
  const products = await Product.find();

  return res.status(200).json({
    success: true,
    data: products,
  });
});

// ============================================================
// GET PRODUCT BY ID OR SLUG
// ============================================================

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = mongoose.Types.ObjectId.isValid(id)
    ? await Product.findById(id)
    : await Product.findOne({ slug: id });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return res.status(200).json({
    success: true,
    data: product,
  });
});

// ============================================================
// CREATE PRODUCT
// ============================================================

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    shortDescription,
    description,
    brand,
    category,
    tags,
    sku,
    price,
    currency,
    inventory,
    variants,
    specifications,
    status,
    isFeatured,
    mediaMap,
  } = req.body;

  // ==========================================================
  // BASIC VALIDATION
  // ==========================================================

  if (!name?.trim()) {
    throw new ApiError(400, "Product name is required");
  }

  if (!category) {
    throw new ApiError(400, "Category is required");
  }

  // ==========================================================
  // VALIDATE CATEGORY
  // ==========================================================

  if (!mongoose.Types.ObjectId.isValid(category)) {
    throw new ApiError(400, "Invalid category ID");
  }

  const categoryExists = await Category.exists({
    _id: category,
  });

  if (!categoryExists) {
    throw new ApiError(404, "Category does not exist");
  }

  // ==========================================================
  // GENERATE PRODUCT SLUG
  // ==========================================================

  let productSlug = createSlug(slug || name);

  const existingProduct = await Product.findOne({
    slug: productSlug,
  });

  if (existingProduct) {
    let counter = 1;
    const originalSlug = productSlug;

    while (
      await Product.exists({
        slug: `${originalSlug}-${counter}`,
      })
    ) {
      counter++;
    }

    productSlug = `${originalSlug}-${counter}`;
  }

  // ==========================================================
  // PRODUCT SKU
  // ==========================================================

  let normalizedSku;

  if (sku?.trim()) {
    normalizedSku = sku.trim().toUpperCase();

    const existingSku = await Product.findOne({
      sku: normalizedSku,
    });

    if (existingSku) {
      throw new ApiError(409, "Product SKU already exists");
    }
  }

  let parsedTags = [];

  if (tags) {
    try {
      parsedTags = typeof tags === "string" ? JSON.parse(tags) : tags;
    } catch {
      // Allow comma-separated tags
      parsedTags = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
    }
  }

  if (!Array.isArray(parsedTags)) {
    throw new ApiError(400, "Tags must be an array");
  }

  parsedTags = parsedTags
    .map((tag) => String(tag).trim().toLowerCase())
    .filter(Boolean);

  let parsedInventory = {};

  if (inventory) {
    try {
      parsedInventory =
        typeof inventory === "string" ? JSON.parse(inventory) : inventory;
    } catch {
      throw new ApiError(400, "Invalid inventory format");
    }
  }

  let parsedVariants = [];

  if (variants) {
    try {
      parsedVariants =
        typeof variants === "string" ? JSON.parse(variants) : variants;
    } catch {
      throw new ApiError(400, "Invalid variants format");
    }
  }

  if (!Array.isArray(parsedVariants)) {
    throw new ApiError(400, "Variants must be an array");
  }

  const hasVariants = parsedVariants.length > 0;

  if (!hasVariants && (price === undefined || price === null || price === "")) {
    throw new ApiError(400, "Price is required for a product without variants");
  }

  // ==========================================================
  // VARIANT VALIDATION
  // ==========================================================

  if (hasVariants) {
    const variantSkus = parsedVariants.map((variant) =>
      variant.sku?.trim().toUpperCase(),
    );

    // Every variant needs SKU
    if (variantSkus.some((variantSku) => !variantSku)) {
      throw new ApiError(400, "Every variant must have a SKU");
    }

    // Duplicate SKUs inside this product
    const uniqueSkus = new Set(variantSkus);

    if (uniqueSkus.size !== variantSkus.length) {
      throw new ApiError(400, "Variant SKUs must be unique");
    }

    // Every variant needs price
    for (const variant of parsedVariants) {
      if (
        variant.price === undefined ||
        variant.price === null ||
        variant.price === ""
      ) {
        throw new ApiError(400, `Price is required for variant ${variant.sku}`);
      }
    }

    // ========================================================
    // CHECK DEFAULT VARIANTS
    // ========================================================

    const defaultVariants = parsedVariants.filter(
      (variant) => variant.isDefault === true,
    );

    if (defaultVariants.length > 1) {
      throw new ApiError(400, "Only one variant can be the default variant");
    }

    // Automatically make first variant default
    if (defaultVariants.length === 0) {
      parsedVariants[0].isDefault = true;
    }
  }

  let parsedSpecifications = {};

  if (specifications) {
    try {
      parsedSpecifications =
        typeof specifications === "string"
          ? JSON.parse(specifications)
          : specifications;
    } catch {
      throw new ApiError(400, "Invalid specifications format");
    }
  }

  let parsedMediaMap = {
    product: [],
    variants: {},
  };

  if (mediaMap) {
    try {
      parsedMediaMap =
        typeof mediaMap === "string" ? JSON.parse(mediaMap) : mediaMap;
    } catch {
      throw new ApiError(400, "Invalid mediaMap format");
    }
  }

  // Make sure expected structure exists
  const productMediaIndexes = Array.isArray(parsedMediaMap.product)
    ? parsedMediaMap.product
    : [];

  const variantMediaMap =
    parsedMediaMap.variants && typeof parsedMediaMap.variants === "object"
      ? parsedMediaMap.variants
      : {};

  const files = req.files || [];

  // ==========================================================
  // VALIDATE MEDIA INDEXES
  // ==========================================================

  const allMediaIndexes = [
    ...productMediaIndexes,
    ...Object.values(variantMediaMap).flat(),
  ];

  for (const index of allMediaIndexes) {
    if (!Number.isInteger(index) || index < 0 || index >= files.length) {
      throw new ApiError(400, `Invalid media file index: ${index}`);
    }
  }

  // ==========================================================
  // UPLOAD IMAGES
  // ==========================================================

  let uploadedImages = [];

  try {
    const uploadResults = await Promise.all(
      files.map(async (file, index) => {
        const uploadedImage = await uploadImage(
          file.buffer,
          "nexbuy/products",
          `${productSlug}-${Date.now()}-${index}`,
        );

        return {
          index,
          url: uploadedImage.secure_url,
          storageKey: uploadedImage.public_id,
        };
      }),
    );

    uploadedImages = uploadResults;
  } catch (error) {
    // Clean up images that were uploaded
    // before another upload failed
    await Promise.all(
      uploadedImages.map((image) =>
        deleteImage(image.storageKey).catch(() => {}),
      ),
    );

    throw error;
  }

  // ==========================================================
  // HELPER: GET MEDIA BY INDEX
  // ==========================================================

  const getMediaByIndex = (index, alt) => {
    const image = uploadedImages.find((item) => item.index === index);

    if (!image) {
      throw new ApiError(400, `Media file ${index} was not uploaded`);
    }

    return {
      url: image.url,
      storageKey: image.storageKey,
      alt: alt || name,
    };
  };

  // ==========================================================
  // BUILD PRODUCT MEDIA
  // ==========================================================

  const productMedia = productMediaIndexes.map((index, position) => {
    const media = getMediaByIndex(index, name);

    return {
      ...media,
      position,
      isPrimary: position === 0,
    };
  });

  // ==========================================================
  // BUILD VARIANT MEDIA
  // ==========================================================

  const finalVariants = parsedVariants.map((variant) => {
    const variantSku = variant.sku.trim().toUpperCase();

    const variantIndexes = variantMediaMap[variantSku] || [];

    const variantMedia = variantIndexes.map((index, position) => {
      const media = getMediaByIndex(index, `${name} ${variantSku}`);

      return {
        ...media,
        position,
        isPrimary: position === 0,
      };
    });

    return {
      ...variant,
      sku: variantSku,
      media: variantMedia,
    };
  });

  try {
    const product = await Product.create({
      name: name.trim(),
      slug: productSlug,
      shortDescription,
      description,
      brand: brand?.trim().toLowerCase(),
      category,
      tags: parsedTags,
      sku: normalizedSku,
      price: hasVariants ? undefined : price,
      currency: currency?.toUpperCase() || "USD",
      inventory: hasVariants ? undefined : parsedInventory,
      variants: finalVariants,
      media: productMedia,
      specifications: parsedSpecifications,
      status: status || "draft",
      isFeatured: isFeatured === true || isFeatured === "true",
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    await Promise.all(
      uploadedImages.map((image) =>
        deleteImage(image.storageKey).catch(() => {}),
      ),
    );

    throw error;
  }
});
