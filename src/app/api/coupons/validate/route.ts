import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { validateCoupon } from "@/lib/coupons";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code : "";
    const subtotal = Number(body?.subtotal);

    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return NextResponse.json(
        { valid: false, error: "Invalid cart subtotal." },
        { status: 400 },
      );
    }

    const result = await validateCoupon({
      code,
      subtotal,
      userEmail: session?.user?.email || body?.email || null,
    });

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: 400 },
      );
    }

    return NextResponse.json({
      valid: true,
      code: result.code,
      type: result.coupon.type,
      value: result.coupon.value,
      discount: result.discount,
      message: result.message,
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return NextResponse.json(
      { valid: false, error: "Failed to validate coupon." },
      { status: 500 },
    );
  }
}
