import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { isAdminEmail } from "@/lib/admin";
import { resend, EMAIL_CONFIG } from "@/lib/resend";
import { escapeHtml } from "@/lib/utils";

export const dynamic = "force-dynamic";

const INSTAGRAM_HANDLE = "conscentfragrances";
const INSTAGRAM_DM_URL = `https://ig.me/m/${INSTAGRAM_HANDLE}`;

function formatItemList(items: Array<{ name: string; size: string }>): string {
  const labels = items.map((it) => `${it.name} (${it.size})`);
  if (labels.length === 0) return "your CONSCENT order";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!isAdminEmail(session?.user?.email)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is not configured." },
        { status: 500 },
      );
    }

    const body = await req.json();
    const orderId =
      typeof body?.orderId === "string" ? body.orderId.trim() : "";

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    await connectDB();

    const order = await Order.findOne({ orderId });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const recipientEmail = order.customer?.email?.trim();
    if (!recipientEmail) {
      return NextResponse.json(
        { error: "This order has no customer email address." },
        { status: 400 },
      );
    }

    const fullName = order.customer?.fullName?.trim() || "";
    const firstName = fullName.split(/\s+/)[0] || "there";
    const itemsList = formatItemList(order.items || []);

    const mailtoHref = `mailto:${EMAIL_CONFIG.supportEmail}?subject=${encodeURIComponent(
      `Feedback on Order #${order.orderId}`,
    )}&body=${encodeURIComponent(
      `Hi CONSCENT team,\n\nHere's my honest feedback on ${itemsList}:\n\n- First impression / scent:\n- Longevity & projection:\n- Bottle / atomizer / packaging:\n\nAnything else:\n`,
    )}`;

    const subject = `Quick honest question about your CONSCENT order #${order.orderId}`;

    const text = [
      `Hey ${firstName},`,
      ``,
      `Hope ${itemsList} (Order #${order.orderId}) has been treating you well.`,
      ``,
      `We're an indie house formulating small batches out of New Delhi, and honest feedback helps us improve way more than polite 5-star reviews ever do. Whether you loved it, felt meh about it, or noticed anything wrong, we genuinely want to hear it.`,
      ``,
      `Just hit reply to this email (or DM us on Instagram @${INSTAGRAM_HANDLE} and mention #${order.orderId}) and tell us in a line or two:`,
      `- Scent & first impression: what worked, or what didn't?`,
      `- Longevity & projection: how did it actually perform on your skin or clothes?`,
      `- Bottle, atomizer & packaging: did everything arrive clean and leak-free?`,
      ``,
      `No forms, no pressure — even a single honest sentence helps.`,
      ``,
      `DM on Instagram (@${INSTAGRAM_HANDLE}): ${INSTAGRAM_DM_URL}`,
      `Email support: ${EMAIL_CONFIG.supportEmail}`,
      ``,
      `Thanks for giving us a shot,`,
      `Team CONSCENT`,
    ].join("\n");

    const html = `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:40px 16px;background-color:#090909;color:#F8F8F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
        <div style="max-width:560px;margin:0 auto;background-color:#111111;border:1px solid #262626;border-radius:16px;padding:36px 28px;">

          <div style="border-bottom:1px solid #222222;padding-bottom:20px;margin-bottom:24px;">
            <h1 style="margin:0;font-size:24px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#F8F8F8;">
              CONS<span style="color:#B5121B;">CENT</span>
            </h1>
            <p style="margin:6px 0 0 0;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#888888;">
              Small-batch Extrait &bull; New Delhi
            </p>
          </div>

          <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#F8F8F8;">
            Hey <strong>${escapeHtml(firstName)}</strong>,
          </p>

          <p style="margin:0 0 16px 0;font-size:14px;line-height:1.7;color:#d4d4d4;">
            Hope <strong style="color:#F8F8F8;">${escapeHtml(itemsList)}</strong> (Order <span style="font-family:monospace;color:#F8F8F8;">#${escapeHtml(order.orderId)}</span>) has been treating you well.
          </p>

          <p style="margin:0 0 20px 0;font-size:14px;line-height:1.7;color:#d4d4d4;">
            We&apos;re still building CONSCENT batch by batch, and genuinely honest feedback helps us way more than polite compliments. Whether you loved it, felt meh about it, or ran into something frustrating &mdash; we&apos;d really like to know.
          </p>

          <div style="background-color:#181818;border:1px solid #2a2a2a;border-left:3px solid #B5121B;border-radius:10px;padding:18px 20px;margin:0 0 24px 0;">
            <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#B5121B;">
              Good, Bad, or Anything In Between
            </p>
            <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.8;color:#d4d4d4;">
              <li><strong style="color:#F8F8F8;">Scent:</strong> what worked for you, or what didn&apos;t?</li>
              <li><strong style="color:#F8F8F8;">Performance:</strong> how did longevity and projection hold up?</li>
              <li><strong style="color:#F8F8F8;">Bottle &amp; atomizer:</strong> did everything arrive clean and spraying smoothly?</li>
            </ul>
          </div>

          <p style="margin:0 0 24px 0;font-size:14px;line-height:1.7;color:#d4d4d4;">
            No survey links or long forms &mdash; just hit <strong style="color:#F8F8F8;">Reply</strong> to this email (even one honest line helps), or DM us on Instagram (<strong style="color:#F8F8F8;">@${INSTAGRAM_HANDLE}</strong>) and mention <span style="font-family:monospace;color:#F8F8F8;">#${escapeHtml(order.orderId)}</span>:
          </p>

          <div style="margin:0 0 28px 0;">
            <a href="${mailtoHref}"
               style="display:inline-block;background-color:#B5121B;color:#F8F8F8;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;padding:12px 22px;border-radius:999px;margin:0 8px 10px 0;">
              Reply by Email
            </a>
            <a href="${INSTAGRAM_DM_URL}"
               style="display:inline-block;background-color:#1f1f1f;color:#F8F8F8;border:1px solid #3a3a3a;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;padding:11px 22px;border-radius:999px;margin:0 0 10px 0;">
              DM on Instagram
            </a>
          </div>

          <p style="margin:0;font-size:13px;line-height:1.6;color:#a3a3a3;">
            Thanks for giving us a shot,<br />
            <strong style="color:#F8F8F8;">Team CONSCENT</strong>
          </p>

          <div style="border-top:1px solid #222222;margin-top:28px;padding-top:16px;font-size:11px;color:#666666;line-height:1.5;">
            <p style="margin:0;">
              Sent once regarding your order #${escapeHtml(order.orderId)}. Questions or issues?
              <a href="mailto:${EMAIL_CONFIG.supportEmail}" style="color:#B5121B;text-decoration:none;">${EMAIL_CONFIG.supportEmail}</a>
              &bull; +91 7982846176
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || EMAIL_CONFIG.from,
      replyTo: EMAIL_CONFIG.supportEmail,
      to: [recipientEmail],
      bcc: [...EMAIL_CONFIG.adminBcc],
      subject,
      html,
      text,
    });

    if (error) {
      console.error("Resend feedback email error:", error);
      return NextResponse.json(
        { error: error.message || "Failed to send feedback email." },
        { status: 500 },
      );
    }

    const now = new Date();
    order.feedbackEmailSentAt = now;
    order.feedbackEmailCount = (order.feedbackEmailCount ?? 0) + 1;
    await order.save();

    return NextResponse.json({
      success: true,
      orderId: order.orderId,
      feedbackEmailSentAt: now.toISOString(),
      feedbackEmailCount: order.feedbackEmailCount,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send feedback email";
    console.error("Admin feedback email route error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
