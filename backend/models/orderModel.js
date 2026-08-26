import mongoose from "mongoose";

const { Schema } = mongoose;
const decimal = {
  type: Schema.Types.Decimal128,
  required: true,
  get: (value) => (value == null ? null : Number(value.toString())),
  set: (value) => mongoose.Types.Decimal128.fromString(String(value)),
};

const AddressSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, uppercase: true },
  },
  { _id: false },
);

const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId },
    // These are immutable snapshots. Product edits must never alter old orders.
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true },
    attributes: { type: Map, of: String, default: {} },
    imageUrl: String,
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: decimal,
    discountAmount: {
      ...decimal,
      default: () => mongoose.Types.Decimal128.fromString("0"),
    },
    taxAmount: {
      ...decimal,
      default: () => mongoose.Types.Decimal128.fromString("0"),
    },
    lineTotal: decimal,
  },
  { _id: true },
);

const OrderSchema = new Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: (items) => items.length > 0,
    },
    currency: {
      type: String,
      required: true,
      default: "USD",
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
    subtotal: decimal,
    discountTotal: {
      ...decimal,
      default: () => mongoose.Types.Decimal128.fromString("0"),
    },
    taxTotal: {
      ...decimal,
      default: () => mongoose.Types.Decimal128.fromString("0"),
    },
    shippingTotal: {
      ...decimal,
      default: () => mongoose.Types.Decimal128.fromString("0"),
    },
    grandTotal: decimal,
    payment: {
      provider: { type: String, trim: true },
      transactionId: { type: String, trim: true },
      status: {
        type: String,
        enum: ["pending", "authorized", "paid", "failed", "refunded"],
        default: "pending",
      },
      paidAt: Date,
    },
    fulfillment: {
      status: {
        type: String,
        enum: [
          "unfulfilled",
          "processing",
          "shipped",
          "delivered",
          "cancelled",
          "returned",
        ],
        default: "unfulfilled",
      },
      trackingNumber: String,
      carrier: String,
      shippedAt: Date,
      deliveredAt: Date,
    },
    billingAddress: { type: AddressSchema, required: true },
    shippingAddress: { type: AddressSchema, required: true },
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } },
);

OrderSchema.index({ customer: 1, createdAt: -1 });
OrderSchema.index({ "payment.status": 1, createdAt: -1 });
OrderSchema.index({ "fulfillment.status": 1, createdAt: -1 });

export default mongoose.model("Order", OrderSchema);
