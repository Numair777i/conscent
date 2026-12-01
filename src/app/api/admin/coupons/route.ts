import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import { Coupon } from "@/models/Coupon";

async function requireAdmin() {
  const session = await auth();
  if (!isAdminEmail(session?.user?.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  await connectDB();
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await req.json();
    const code = String(body.code || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    const type = body.type === "FIXED" ? "FIXED" : "PERCENTAGE";
    const value = Number(body.value);

    if (!code || code.length < 3) {
      return NextResponse.json(
        { error: "Code must be at least 3 alphanumeric characters." },
        { status: 400 },
      );
    }
    if (!Number.isFinite(value) || value <= 0) {
      return NextResponse.json(
        { error: "Discount value must be greater than 0." },
        { status: 400 },
      );
    }
    if (type === "PERCENTAGE" && value > 95) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 95%." },
        { status: 400 },
      );
    }

    await connectDB();

    const existing = await Coupon.findOne({ code });
    if (existing) {
      return NextResponse.json(
        { error: `Coupon "${code}" already exists.` },
        { status: 409 },
      );
    }

    // Keep coupon valid through 11:59:59 PM IST on the selected expiry date
    let expiresAt: Date | null = null;
    if (typeof body.expiresAt === "string" && body.expiresAt.trim()) {
      const raw = body.expiresAt.trim();
      expiresAt = raw.includes("T")
        ? new Date(raw)
        : new Date(`${raw}T23:59:59+05:30`);
    }

    const coupon = await Coupon.create({
      code,
      type,
      value,
      maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
      minOrderAmount: body.minOrderAmount ? Number(body.minOrderAmount) : 0,
      maxUses: body.maxUses ? Number(body.maxUses) : null,
      onePerUser: Boolean(body.onePerUser),
      expiresAt,
      isActive: true,
    });

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    console.error("Create coupon error:", err);
    return NextResponse.json(
      { error: "Failed to create coupon." },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await req.json();
    const { id, isActive } = body;

    if (
      typeof id !== "string" ||
      !mongoose.Types.ObjectId.isValid(id) ||
      typeof isActive !== "boolean"
    ) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    await connectDB();
    const coupon = await Coupon.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true },
    );
    if (!coupon) {
      return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
    }
    return NextResponse.json({ coupon });
  } catch (err) {
    console.error("Update coupon error:", err);
    return NextResponse.json(
      { error: "Failed to update coupon." },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid coupon id." },
        { status: 400 },
      );
    }

    await connectDB();
    const deleted = await Coupon.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete coupon error:", err);
    return NextResponse.json(
      { error: "Failed to delete coupon." },
      { status: 500 },
    );
  }
}
