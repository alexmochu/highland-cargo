import { NextResponse } from "next/server";

/**
 * Sends instant sales team notifications (and optional buyer confirmation)
 * when a product inquiry or shipping quote is submitted.
 * Gracefully no-ops if optional 3rd-party keys (RESEND_API_KEY, SLACK_WEBHOOK_URL,
 * DISCORD_WEBHOOK_URL) are not configured yet.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      type = "product_inquiry",
      productName,
      name,
      email,
      phone,
      quantity,
      message,
      originHub,
      shippingMethod,
      weightKg,
      cbm,
      estimatedCostUsd,
    } = body || {};

    const notified = [];
    const subject =
      type === "shipping_quote"
        ? `New Shipping Quote Request (${originHub?.toUpperCase() || "GLOBAL"} · ${shippingMethod?.toUpperCase() || "FREIGHT"})`
        : `New Wholesale Inquiry: ${productName || "Product"}`;

    const summaryLines =
      type === "shipping_quote"
        ? [
            `Origin Hub: ${originHub?.toUpperCase() || "-"}`,
            `Method: ${shippingMethod?.toUpperCase() || "-"}`,
            weightKg ? `Weight: ${weightKg} kg` : null,
            cbm ? `Volume: ${cbm} CBM` : null,
            estimatedCostUsd ? `Estimated Cost: $${estimatedCostUsd}` : null,
            `Name: ${name}`,
            `Email: ${email}`,
            `Phone: ${phone}`,
            message ? `Notes: ${message}` : null,
          ].filter(Boolean)
        : [
            `Product: ${productName || "-"}`,
            quantity ? `Quantity / MOQ: ${quantity}` : null,
            `Name: ${name}`,
            `Email: ${email}`,
            `Phone: ${phone}`,
            `Message: ${message}`,
          ].filter(Boolean);

    const textBody = summaryLines.join("\n");

    const resendKey = process.env.RESEND_API_KEY;
    const salesEmail = process.env.SALES_NOTIFICATION_EMAIL;
    const fromEmail = process.env.RESEND_FROM_EMAIL || "Highland Cargo <onboarding@resend.dev>";

    if (resendKey && salesEmail) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [salesEmail],
          subject,
          text: textBody,
        }),
      });
      notified.push("sales_email");

      if (email) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [email],
            subject: `We received your request — Highland Cargo Africa`,
            text: `Hi ${name || "there"},\n\nThank you for contacting Highland Cargo Africa. Our wholesale & logistics team has received your request and will get back to you shortly.\n\nSummary:\n${textBody}\n\nNeed urgent help? Call or WhatsApp +254 707 126 666.\n\nBest regards,\nHighland Cargo Africa`,
          }),
        });
        notified.push("buyer_confirmation");
      }
    }

    const webhookUrl = process.env.SLACK_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;
    if (webhookUrl) {
      const payload = process.env.DISCORD_WEBHOOK_URL
        ? { content: `**${subject}**\n\`\`\`\n${textBody}\n\`\`\`` }
        : { text: `*${subject}*\n${textBody}` };

      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      notified.push("webhook");
    }

    return NextResponse.json({ ok: true, notified });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 200 });
  }
}
