import { NextResponse } from "next/server";
import { getServerEnv, isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { verifyHmacSha256Signature } from "@/lib/payments/webhook";

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        amount?: number;
        notes?: {
          order_id?: string;
          order_number?: string;
          organization_id?: string;
        };
      };
    };
  };
};

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }

  const serverEnv = getServerEnv();
  if (!serverEnv.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  const verified = verifyHmacSha256Signature({
    rawBody,
    signatureHex: signature,
    secret: serverEnv.RAZORPAY_WEBHOOK_SECRET,
  });

  if (!verified) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const eventType = parsed.event ?? "unknown";
  const paymentEntity = parsed.payload?.payment?.entity;
  const eventId =
    request.headers.get("x-razorpay-event-id") ??
    `${eventType}:${paymentEntity?.id ?? "none"}`;

  const admin = createSupabaseAdminClient();

  const { error: ledgerError } = await admin.from("webhook_events").insert({
    provider: "razorpay",
    event_id: eventId,
    event_type: eventType,
    signature_verified: true,
    processed: false,
    payload: parsed,
  });

  // Duplicate event already recorded — return 200 idempotently
  if (ledgerError?.code === "23505") {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  if (eventType === "payment.captured" || eventType === "order.paid") {
    const orderId = paymentEntity?.notes?.order_id;
    const paidAmount = paymentEntity?.amount;
    if (orderId && typeof paidAmount === "number") {
      const { data: order } = await admin
        .from("orders")
        .select("id, organization_id, outlet_id, total_minor_units, payment_status")
        .eq("id", orderId)
        .maybeSingle();

      if (order && Number(order.total_minor_units) === paidAmount && order.payment_status !== "paid") {
        const providerRef = paymentEntity?.id ?? eventId;
        await admin.from("payments").insert({
          organization_id: order.organization_id,
          outlet_id: order.outlet_id,
          order_id: order.id,
          method: "online",
          status: "verified",
          amount_minor_units: paidAmount,
          provider_reference: providerRef,
          webhook_verified: true,
          idempotency_key: `razorpay:${providerRef}`,
        });

        await admin
          .from("orders")
          .update({ payment_status: "paid" })
          .eq("id", order.id);
      }
    }
  }

  await admin
    .from("webhook_events")
    .update({ processed: true })
    .eq("provider", "razorpay")
    .eq("event_id", eventId);

  return NextResponse.json({ ok: true });
}
