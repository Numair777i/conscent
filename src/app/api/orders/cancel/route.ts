import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { escapeHtml, formatINR } from "@/lib/utils";

const resend = new Resend(process.env.RESEND_API_KEY || "");
const CANCELLABLE_STATUSES = ["ORDER_PLACED", "PACKED"] as const;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId =
      typeof body?.orderId === "string" ? body.orderId.trim() : "";
    const verifier =
      typeof body?.verifier === "string"
        ? body.verifier.trim().toLowerCase()
        : "";

    if (!orderId || orderId.length > 40) {
      return NextResponse.json(
        { success: false, error: "Valid Order ID is required." },
        { status: 400 },
      );
    }

    await connectDB();

    const escapedOrderId = orderId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({
      orderId: { $regex: new RegExp(`^${escapedOrderId}$`, "i") },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 },
      );
    }

    // 1. Verify ownership (logged-in owner OR matching email/phone verifier)
    const session = await auth();
    const sessionEmail = session?.user?.email?.toLowerCase().trim();
    const orderEmail = (order.customer?.email || order.userEmail || "")
      .toLowerCase()
      .trim();

    const isOwner = Boolean(
      sessionEmail && orderEmail && sessionEmail === orderEmail,
    );

    if (!isOwner) {
      const orderPhone = (order.customer?.phone || "").replace(/\D/g, "");
      const cleanVerifier = verifier.replace(/\D/g, "");
      const emailMatches = Boolean(orderEmail && orderEmail === verifier);
      const phoneMatches =
        orderPhone.length >= 10 &&
        cleanVerifier.length >= 10 &&
        orderPhone.slice(-10) === cleanVerifier.slice(-10);

      if (!emailMatches && !phoneMatches) {
        return NextResponse.json(
          { success: false, error: "Unauthorized to cancel this order." },
          { status: 403 },
        );
      }
    }

    // 2. Check cancellation eligibility
    if (order.shippingStatus === "CANCELLED") {
      return NextResponse.json(
        { success: false, error: "This order is already cancelled." },
        { status: 400 },
      );
    }

    if (
      !CANCELLABLE_STATUSES.includes(
        order.shippingStatus as (typeof CANCELLABLE_STATUSES)[number],
      ) ||
      Boolean(order.trackingNumber?.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "This order has already been dispatched and can no longer be cancelled.",
        },
        { status: 400 },
      );
    }

    // 3. Atomic update: prevents race condition if admin marks it IN_TRANSIT simultaneously
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        shippingStatus: { $in: [...CANCELLABLE_STATUSES] },
        $or: [
          { trackingNumber: { $exists: false } },
          { trackingNumber: null },
          { trackingNumber: "" },
        ],
      },
      { $set: { shippingStatus: "CANCELLED" } },
      { new: true },
    );

    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Order status changed while processing. It can no longer be cancelled.",
        },
        { status: 409 },
      );
    }

    // 4. Send cancellation confirmation email to customer + BCC admin for refund action
    if (process.env.RESEND_API_KEY && orderEmail) {
      const customerName = order.customer?.fullName || "Fragrance Patron";
      const isPaid = updated.paymentStatus === "PAID";

      try {
        await resend.emails.send({
          from:
            process.env.EMAIL_FROM ||
            "CONSCENT Fragrances <orders@conscentfragrances.com>",
          replyTo: "support@conscentfragrances.com",
          to: [orderEmail],
          bcc: ["conscent7@gmail.com"],
          subject: `Order Cancelled: ${updated.orderId} | CONSCENT Fragrances`,
          html: `
            <div style="background-color: #000000; color: #ffffff; padding: 40px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
              <div style="max-width: 560px; margin: 0 auto; background-color: #0a0a0a; border: 1px solid #222222; padding: 32px; border-radius: 8px;">
                <h1 style="font-size: 24px; letter-spacing: 0.15em; text-transform: uppercase; margin: 0 0 20px 0; font-weight: 800;">
                  CONS<span style="color: #e11d48;">CENT</span>
                </h1>
                <p style="color: #cccccc; font-size: 14px; line-height: 1.6;">
                  Hey <strong>${escapeHtml(customerName)}</strong>, your order <strong>${escapeHtml(updated.orderId)}</strong> has been cancelled as requested.
                </p>
                <div style="background-color: #141414; border: 1px solid #262626; padding: 16px; border-radius: 6px; margin: 20px 0; font-size: 13px; color: #bbb;">
                  <p style="margin: 0;"><strong>Order ID:</strong> ${escapeHtml(updated.orderId)}</p>
                  <p style="margin: 6px 0 0;"><strong>Amount:</strong> ${formatINR(updated.total)}</p>
                  <p style="margin: 6px 0 0;"><strong>Refund Status:</strong> ${
                    isPaid
                      ? "Will be credited to your original payment method within 5–7 business days."
                      : "No payment was captured for this order."
                  }</p>
                </div>
                <p style="font-size: 12px; color: #777; margin-top: 24px;">
                  Need help? Email <a href="mailto:support@conscentfragrances.com" style="color: #e11d48; text-decoration: none;">support@conscentfragrances.com</a>.
                </p>
              </div>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error("Cancellation email error:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      orderId: updated.orderId,
      shippingStatus: updated.shippingStatus,
    });
  } catch (error) {
    console.error("Cancel order error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to cancel order." },
      { status: 500 },
    );
  }
}
