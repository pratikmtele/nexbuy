import mongoose from "mongoose";

const { Schema } = mongoose;

const ReviewSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120 },
    comment: { type: String, required: true, trim: true, maxlength: 5000 },
    media: [
      {
        url: String,
        storageKey: String,
        type: { type: String, enum: ["image", "video"] },
      },
    ],
    verifiedPurchase: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "published", "rejected"],
      default: "pending",
    },
    helpfulCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Review", ReviewSchema);
