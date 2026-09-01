import mongoose from "mongoose";

const { Schema } = mongoose;

const decimal = {
  type: Schema.Types.Decimal128,
  required: true,
  get: (value) => (value == null ? null : Number(value.toString())),
  set: (value) => {
    if (value == null || value === "") {
      return value;
    }
    return mongoose.Types.Decimal128.fromString(String(value));
  },
};

const MediaSchema = new Schema(
  {
    url: { type: String, required: true },
    storageKey: String,
    alt: String,
    position: { type: Number, default: 0 },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);
const InventorySchema = new Schema(
  {
    quantity: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    trackQuantity: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },
  },
  { _id: false },
);
const VariantSchema = new Schema({
  sku: { type: String, required: true, trim: true, uppercase: true },
  attributes: { type: Map, of: String, default: {} },
  price: decimal,
  inventory: { type: InventorySchema, default: () => ({}) },
  media: { type: [MediaSchema], default: [] },
  isDefault: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
});

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: { type: String, trim: true, maxlength: 500 },
    description: { type: String, trim: true },
    brand: { type: String, trim: true, lowercase: true, index: true },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    tags: [{ type: String, trim: true, lowercase: true }],
    sku: { type: String, trim: true, uppercase: true, sparse: true },
    price: {
      ...decimal,
      required: false,
    },
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
    inventory: { type: InventorySchema, default: () => ({}) },
    variants: { type: [VariantSchema], default: [] },
    media: { type: [MediaSchema], default: [] },
    specifications: { type: Map, of: Schema.Types.Mixed, default: {} },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
    },
    status: {
      type: String,
      enum: ["draft", "active", "inactive", "archived"],
      default: "draft",
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } },
);

ProductSchema.index({ categories: 1, status: 1, isFeatured: -1 });

ProductSchema.index({
  name: "text",
  shortDescription: "text",
  description: "text",
  tags: "text",
});

export default mongoose.model("Product", ProductSchema);
