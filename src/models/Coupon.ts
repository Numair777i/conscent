import mongoose, { Schema, Document, Model } from "mongoose";

export type CouponType = "PERCENTAGE" | "FIXED";

export interface ICoupon extends Document {
  code: string;
  type: CouponType;
  value: number; // % (1-100) for PERCENTAGE, or ₹ amount for FIXED
  maxDiscount?: number | null; // Optional ₹ cap for PERCENTAGE coupons
  minOrderAmount: number;
  maxUses?: number | null; // null = unlimited
  usedCount: number;
  onePerUser: boolean;
  expiresAt?: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["PERCENTAGE", "FIXED"],
      required: true,
    },
    value: { type: Number, required: true, min: 1 },
    maxDiscount: { type: Number, default: null },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxUses: { type: Number, default: null },
    usedCount: { type: Number, default: 0, min: 0 },
    onePerUser: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Coupon: Model<ICoupon> =
  mongoose.models.Coupon || mongoose.model<ICoupon>("Coupon", CouponSchema);