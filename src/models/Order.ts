import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrderItem {
  productId: string;
  slug: string;
  name: string;
  size: string;
  price: number;
  qty: number;
  image?: string;
}

export interface IShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export const SHIPPING_STATUSES = [
  "ORDER_PLACED",
  "PACKED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RTO",
  "RETURN_REQUESTED",
  "RETURNED",
] as const;

export type PaymentStatus = "PENDING" | "PAID" | "FAILED";
export type PaymentMethod = "RAZORPAY_ONLINE" | "COD";
export type ShippingStatus = (typeof SHIPPING_STATUSES)[number];

export interface IOrder extends Document {
  orderId: string;
  userId?: string;
  userEmail?: string;
  customer: IShippingAddress;
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shipping: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  shippingStatus: ShippingStatus;
  trackingNumber?: string;
  carrier: string;
  deliveredAt?: Date;
  feedbackEmailSentAt?: Date;
  feedbackEmailCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: { type: String, index: true },
    userEmail: { type: String, index: true },
    customer: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    items: [
      {
        productId: { type: String, required: true },
        slug: { type: String, required: true },
        name: { type: String, required: true },
        size: { type: String, required: true },
        price: { type: Number, required: true },
        qty: { type: Number, required: true },
        image: { type: String },
      },
    ],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponCode: { type: String, uppercase: true, trim: true, index: true },
    shipping: { type: Number, required: true },
    total: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED"],
      default: "PENDING",
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ["RAZORPAY_ONLINE", "COD"],
      default: "RAZORPAY_ONLINE",
    },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: { type: String },
    shippingStatus: {
      type: String,
      enum: [...SHIPPING_STATUSES],
      default: "ORDER_PLACED",
    },
    trackingNumber: { type: String, index: true },
    carrier: { type: String, default: "Delhivery Surface" },
    deliveredAt: { type: Date },
    feedbackEmailSentAt: { type: Date },
    feedbackEmailCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  },
);

// Compound index for fast account order history queries
OrderSchema.index({ userEmail: 1, createdAt: -1 });

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
