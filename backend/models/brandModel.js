import mongoose from "mongoose";

const { Schema } = mongoose;

const BrandSchema = new Schema(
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
    logo: { url: String, storageKey: String, alt: String },
    description: { type: String, trim: true, maxlength: 4000 },
    website: { type: String, trim: true },
    country: { type: String, trim: true, maxlength: 2, uppercase: true }, // ISO 3166-1 alpha-2
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

BrandSchema.index({ isActive: 1, name: 1 });

export default mongoose.model("Brand", BrandSchema);
