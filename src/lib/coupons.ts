import { connectDB } from "@/lib/db";
import { Coupon, ICoupon } from "@/models/Coupon";
import { Order } from "@/models/Order";
import { formatINR } from "@/lib/utils";

export interface CouponValidationResult {
  valid: true;
  coupon: ICoupon;
  code: string;
  discount: number;
  message: string;
}

export interface CouponValidationError {
  valid: false;
  error: string;
}

export async function validateCoupon(params: {
  code: string;
  subtotal: number;
  userEmail?: string | null;
}): Promise<CouponValidationResult | CouponValidationError> {
  const normalizedCode = params.code.trim().toUpperCase();
  if (!normalizedCode) {
    return { valid: false, error: "Please enter a coupon code." };
  }

  await connectDB();

  const coupon = await Coupon.findOne({ code: normalizedCode });
  if (!coupon || !coupon.isActive) {
    return { valid: false, error: "Invalid or inactive coupon code." };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, error: "This coupon has expired." };
  }

  if (
    typeof coupon.maxUses === "number" &&
    coupon.maxUses > 0 &&
    coupon.usedCount >= coupon.maxUses
  ) {
    return { valid: false, error: "This coupon has reached its usage limit." };
  }

  if (params.subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      error: `Minimum order of ${formatINR(coupon.minOrderAmount)} required for this code.`,
    };
  }

  if (coupon.onePerUser && params.userEmail) {
    const cleanEmail = params.userEmail.toLowerCase().trim();
    const priorPaidOrder = await Order.exists({
      userEmail: cleanEmail,
      couponCode: normalizedCode,
      paymentStatus: "PAID",
    });
    if (priorPaidOrder) {
      return {
        valid: false,
        error: "You have already used this coupon on a previous order.",
      };
    }
  }

  let discount = 0;
  if (coupon.type === "PERCENTAGE") {
    discount = Math.round((params.subtotal * coupon.value) / 100);
    if (typeof coupon.maxDiscount === "number" && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = Math.round(coupon.value);
  }

  // Never exceed subtotal, and leave at least ₹1 for Razorpay
  discount = Math.max(0, Math.min(discount, Math.max(0, params.subtotal - 1)));

  const label =
    coupon.type === "PERCENTAGE"
      ? `${coupon.value}% off${coupon.maxDiscount ? ` (up to ${formatINR(coupon.maxDiscount)})` : ""}`
      : `${formatINR(coupon.value)} off`;

  return {
    valid: true,
    coupon,
    code: coupon.code,
    discount,
    message: `${coupon.code} applied — ${label}`,
  };
}

/** Call ONLY once when an order transitions atomically to PAID. */
export async function incrementCouponUsage(couponCode?: string | null) {
  if (!couponCode) return;
  try {
    await connectDB();
    await Coupon.updateOne(
      { code: couponCode.toUpperCase().trim() },
      { $inc: { usedCount: 1 } },
    );
  } catch (err) {
    console.error("Failed to increment coupon usage:", err);
  }
}
