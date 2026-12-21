import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { Order, SHIPPING_STATUSES, type ShippingStatus } from "@/models/Order";
import { Resend } from "resend";
import { isAdminEmail } from "@/lib/admin";
import { escapeHtml } from "@/lib/utils";

export const dynamic = "force-dynamic";

const resend = new Resend(process.env.RESEND_API_KEY || "");

const STATUS_EMAIL_META: Record<
  ShippingStatus,
  { title: string; description: string; color: string }
> = {
  ORDER_PLACED: {
    title: "Order Confirmed",
    description:
      "We have received your order and our studio is preparing your formulation for packing.",
    color: "#22c55e",
  },
  PACKED: {
    title: "Order Packed & Ready",
    description:
      "Your fragrance bottle has been inspected, packed, and sealed. Pickup is scheduled shortly.",
    color: "#22c55e",
  },
  IN_TRANSIT: {
    title: "Shipment Dispatched",
    description:
      "Your bespoke parfum blend has been packed and handed over to our courier partner. It is now in transit from our New Delhi facility.",
    color: "#22c55e",
  },
  OUT_FOR_DELIVERY: {
    title: "Out for Delivery Today",
    description:
      "Your CONSCENT parcel is out for delivery with the local courier executive today. Please keep your phone reachable.",
    color: "#22c55e",
  },
  DELIVERED: {
    title: "Package Delivered",
    description:
      "Your CONSCENT package has been delivered. We hope you love the fragrance!",
    color: "#22c55e",
  },
  CANCELLED: {
    title: "Order Cancelled",
    description:
      "Your order has been cancelled. If a payment was captured, your refund will be credited to your original payment method within 5–7 business days.",
    color: "#ef4444",
  },
  RTO: {
    title: "Shipment Returning to Origin (RTO)",
    description:
      "Our courier partner could not complete delivery and the parcel is being returned to our New Delhi studio. Reply to this email or WhatsApp us to reschedule dispatch or arrange a refund.",
    color: "#f59e0b",
  },
  RETURN_REQUESTED: {
    title: "Return / Replacement Request Confirmed",
    description:
      "Your return or replacement request is now active. Our team will coordinate reverse pickup via our courier partner and share the pickup details shortly.",
    color: "#f59e0b",
  },
  RETURNED: {
    title: "Returned Parcel Received",
    description:
      "We have received your returned parcel at our studio. Any approved replacement dispatch or refund (5–7 business days) is now being processed.",
    color: "#3b82f6",
  },
};

// Only the logged-in admin (matched by session email) may use this API.
async function isAuthorizedAdmin(): Promise<boolean> {
  try {
    const session = await auth();
    return isAdminEmail(session?.user?.email);
  } catch (err) {
    console.error("Session check error in admin orders:", err);
    return false;
  }
}

export async function GET() {
  try {
    const isAuthed = await isAuthorizedAdmin();
    if (!isAuthed) {
      console.warn("Unauthorized access attempt to /api/admin/orders");
      return NextResponse.json(
        { error: "Unauthorized", orders: [] },
        { status: 401 },
      );
    }

    await connectDB();

    const orders = await Order.find({}).sort({ createdAt: -1 }).lean();

    return NextResponse.json({ success: true, orders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch orders";
    console.error("Admin GET orders error:", error);
    return NextResponse.json({ error: message, orders: [] }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const isAuthed = await isAuthorizedAdmin();
    if (!isAuthed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { orderId, shippingStatus, trackingNumber } = body;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    await connectDB();

    const order = await Order.findOne({ orderId });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (shippingStatus !== undefined && shippingStatus !== null) {
      if (!SHIPPING_STATUSES.includes(shippingStatus as ShippingStatus)) {
        return NextResponse.json(
          { error: "Invalid shippingStatus" },
          { status: 400 },
        );
      }
      order.shippingStatus = shippingStatus as ShippingStatus;
      if (shippingStatus === "DELIVERED" && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }
    }

    // Only update trackingNumber if an actual non-empty string is provided
    if (typeof trackingNumber === "string" && trackingNumber.trim() !== "") {
      order.trackingNumber = trackingNumber.trim();
    }

    const updatedOrder = await order.save();

    const plainOrder = (typeof updatedOrder.toObject === "function"
      ? updatedOrder.toObject()
      : updatedOrder) as unknown as Record<string, unknown>;

    const recipientEmail =
      updatedOrder.customer?.email ||
      (typeof plainOrder.customerEmail === "string"
        ? plainOrder.customerEmail
        : "") ||
      (typeof plainOrder.email === "string" ? plainOrder.email : "");

    const customerName =
      updatedOrder.customer?.fullName ||
      (typeof plainOrder.customerName === "string"
        ? plainOrder.customerName
        : "") ||
      "Fragrance Patron";

    const rawTracking =
      updatedOrder.trackingNumber ||
      (typeof plainOrder.trackingNumber === "string"
        ? plainOrder.trackingNumber
        : "");

    const activeTrackingNo = rawTracking
      ? rawTracking
      : "Generated upon dispatch (Will update via SMS/Email)";

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://conscentfragrances.com";

    // Always read the saved status so AWB-only updates never send "undefined"
    const activeStatus = updatedOrder.shippingStatus;
    const statusLabel = activeStatus.replace(/_/g, " ");
    const emailMeta = STATUS_EMAIL_META[activeStatus];

    // Send Status Update Email via Resend
    if (process.env.RESEND_API_KEY && recipientEmail) {
      try {
        await resend.emails.send({
          from:
            process.env.EMAIL_FROM ||
            "CONSCENT <orders@conscentfragrances.com>",
          replyTo: "support@conscentfragrances.com",
          to: [recipientEmail],
          bcc: ["conscent7@gmail.com"],
          subject: `${emailMeta.title} — #${updatedOrder.orderId} | CONSCENT Fragrances`,
          html: `
            <div style="background-color: #000000; color: #ffffff; padding: 40px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
              <div style="max-width: 560px; margin: 0 auto; background-color: #0a0a0a; border: 1px solid #222222; padding: 32px; border-radius: 8px;">
                
                <div style="border-bottom: 1px solid #222222; padding-bottom: 20px; margin-bottom: 24px;">
                  <h1 style="font-size: 26px; letter-spacing: 0.15em; text-transform: uppercase; margin: 0; font-weight: 800; color: #ffffff;">
                    CONS<span style="color: #e11d48;">CENT</span>
                  </h1>
                  <p style="margin: 6px 0 0 0; color: #888888; font-size: 13px; letter-spacing: 0.05em;">
                    Scent you can't say no to.
                  </p>
                </div>

                <div style="background-color: #141414; border: 1px solid #262626; padding: 16px; border-radius: 6px; margin-bottom: 24px;">
                  <p style="margin: 0; font-size: 14px; color: #ddd;"><strong>Order ID:</strong> ${escapeHtml(updatedOrder.orderId)}</p>
                  <p style="margin: 6px 0 0; font-size: 14px; color: #ddd;"><strong>Tracking Number (AWB):</strong> <span style="color: #e11d48; font-family: monospace; font-size: 14px; font-weight: bold;">${escapeHtml(activeTrackingNo)}</span></p>
                  <p style="margin: 6px 0 0; font-size: 14px; color: #aaa;"><strong>Current Status:</strong> <span style="color: ${emailMeta.color}; font-weight: bold;">${escapeHtml(statusLabel)}</span></p>
                </div>

                <p style="color: #cccccc; font-size: 14px; line-height: 1.6; margin: 0 0 24px 0;">
                  Hey <strong>${escapeHtml(customerName)}</strong>, ${emailMeta.description}
                </p>

                <div style="text-align: center; margin: 32px 0;">
                  <a href="${appUrl}/track?orderId=${encodeURIComponent(updatedOrder.orderId)}" 
                     style="background-color: #ffffff; color: #000000; text-decoration: none; padding: 12px 28px; font-size: 12px; font-weight: bold; letter-spacing: 0.15em; text-transform: uppercase; border-radius: 4px; display: inline-block;">
                    Track Live Shipment
                  </a>
                </div>

                <div style="border-top: 1px solid #222222; margin-top: 32px; padding-top: 16px; font-size: 11px; color: #666; text-align: center;">
                  <p style="margin: 0 0 4px 0;">Courier tracking scans may take up to 6–12 hours after pickup to reflect on carrier servers.</p>
                  <p style="margin: 0;">Support: <a href="mailto:support@conscentfragrances.com" style="color: #e11d48; text-decoration: none;">support@conscentfragrances.com</a> | +91 7982846176</p>
                </div>

              </div>
            </div>
          `,
        });
      } catch (emailError) {
        console.error("Failed to send order status update email:", emailError);
      }
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update order";
    console.error("Admin PATCH order error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
