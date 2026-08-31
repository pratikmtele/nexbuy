import mongoose from "mongoose";

const { Schema } = mongoose;

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    description: { type: String, trim: true, maxlength: 2000 },
    image: {
      url: String,
      publicId: String,
      alt: String,
    },
    isActive: { type: Boolean, default: true },
    seo: {
      title: { type: String, trim: true, maxlength: 70 },
      description: { type: String, trim: true, maxlength: 160 },
    },
  },
  { timestamps: true },
);

CategorySchema.index({ parent: 1, isActive: 1, sortOrder: 1 });

export default mongoose.model("Category", CategorySchema);
