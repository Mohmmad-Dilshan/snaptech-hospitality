import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getTenantRazorpayCredentials } from "@/lib/payments/tenant-razorpay";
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

/**
 * Per-tenant Razorpay webhook endpoint.
 * Verifies HMAC-SHA256 strictly using THAT client's own decrypted webhook secret
 * and enforces organization_id tenant isolation when marking orders paid.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ orgId: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }

  const { orgId } = await context.params;
  if (!orgId) {
    return NextResponse.json({ error: "missing_org" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const creds = await getTenantRazorpayCredentials(admin, orgId);
  if (!creds?.webhookSecret) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  const verified = verifyHmacSha256Signature({
    rawBody,
    signatureHex: signature,
    secret: creds.webhookSecret,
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
    `${orgId}:${eventType}:${paymentEntity?.id ?? "none"}`;

  const { error: ledgerError } = await admin.from("webhook_events").insert({
    provider: "razorpay",
    event_id: eventId,
    event_type: eventType,
    signature_verified: true,
    processed: false,
    payload: parsed,
  });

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
        .eq("organization_id", orgId)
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
          .eq("id", order.id)
          .eq("organization_id", orgId);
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
