import Category from "../models/categoryModel.js";
import { uploadImage, deleteImage } from "../utils/cloudinaryImage.js";
import createSlug from "../utils/slug.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

export const createCategory = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    description,
    isActive,
    imageAlt,
    seoTitle,
    seoDescription,
  } = req.body;

  if (!name) {
    return res.status(400).json({
      success: false,
      message: "Category name is required",
    });
  }

  const categorySlug = createSlug(slug || name);

  const existingCategory = await Category.findOne({
    slug: categorySlug,
  });

  if (existingCategory) {
    return res.status(409).json({
      success: false,
      message: "Category slug already exists",
    });
  }

  let image = {};

  // Upload image if provided
  if (req.file) {
    const uploadedImage = await uploadImage(
      req.file.buffer,
      "nexbuy/categories",
      categorySlug,
    );

    image = {
      url: uploadedImage.secure_url,
      publicId: uploadedImage.public_id,
      alt: imageAlt || name,
    };
  }

  const category = await Category.create({
    name,
    slug: categorySlug,
    description,
    image,
    isActive:
      isActive !== undefined ? isActive === "true" || isActive === true : true,
    seo: {
      title: seoTitle,
      description: seoDescription,
    },
  });

  return res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    name,
    slug,
    description,
    isActive,
    imageAlt,
    seoTitle,
    seoDescription,
  } = req.body;

  const category = await Category.findById(id);

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  // Generate slug
  let categorySlug = category.slug;

  if (slug !== undefined) {
    categorySlug = createSlug(slug);
  } else if (name !== undefined && name !== category.name) {
    categorySlug = createSlug(name);
  }

  // Check slug uniqueness
  if (categorySlug !== category.slug) {
    const existingCategory = await Category.findOne({
      slug: categorySlug,
      _id: { $ne: id },
    });

    if (existingCategory) {
      let counter = 1;
      const originalSlug = categorySlug;

      while (
        await Category.exists({
          slug: `${originalSlug}-${counter}`,
          _id: { $ne: id },
        })
      ) {
        counter++;
      }

      categorySlug = `${originalSlug}-${counter}`;
    }
  }

  // Update category fields
  const updateData = {};

  Object.assign(updateData, {
    ...(name !== undefined && { name }),
    ...(slug !== undefined && { slug }),
    ...(description !== undefined && { description }),
    ...(isActive !== undefined && { isActive }),
    ...(imageAlt !== undefined && { "image.alt": imageAlt }),
    ...(seoTitle !== undefined && { "seo.title": seoTitle }),
    ...(seoDescription !== undefined && {
      "seo.description": seoDescription,
    }),
  });

  // Replace image if a new image is uploaded

  if (req.file) {
    const uploadedImage = await uploadImage(
      req.file.buffer,
      "nexbuy/categories",
      categorySlug,
    );

    updateData["image.url"] = uploadedImage.secure_url;
    updateData["image.publicId"] = uploadedImage.public_id;

    if (imageAlt === undefined) {
      updateData["image.alt"] = name || category.name;
    }

    // Delete old image
    if (category.image?.publicId) {
      deleteImage(category.image.publicId);
    }
  }

  const updatedCategory = await Category.findByIdAndUpdate(
    id,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    },
  );

  return res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: updatedCategory,
  });
});
