import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { verifyHmacSha256Signature } from "@/lib/payments/webhook";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export type RazorpayWebhookPayload = {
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

async function recordVerifiedOrderPayment(params: {
  admin: AdminClient;
  orderId: string;
  paidAmount: number;
  providerRef: string;
  orgScopeId?: string;
}): Promise<void> {
  const { admin, orderId, paidAmount, providerRef, orgScopeId } = params;
  let query = admin
    .from("orders")
    .select("id, organization_id, outlet_id, total_minor_units, payment_status")
    .eq("id", orderId);
  if (orgScopeId) {
    query = query.eq("organization_id", orgScopeId);
  }
  const { data: order } = await query.maybeSingle();

  if (!order || Number(order.total_minor_units) !== paidAmount || order.payment_status === "paid") {
    return;
  }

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

  let updateQuery = admin
    .from("orders")
    .update({ payment_status: "paid" })
    .eq("id", order.id);
  if (orgScopeId) {
    updateQuery = updateQuery.eq("organization_id", orgScopeId);
  }
  await updateQuery;
}

/**
 * Shared HMAC-SHA256 verified, idempotent Razorpay webhook processor.
 * When orgScopeId is provided, enforces strict tenant isolation on order lookups.
 */
export async function processRazorpayWebhook(params: {
  request: Request;
  admin: AdminClient;
  webhookSecret: string;
  orgScopeId?: string;
}): Promise<NextResponse> {
  const { request, admin, webhookSecret, orgScopeId } = params;
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (
    !verifyHmacSha256Signature({
      rawBody,
      signatureHex: signature,
      secret: webhookSecret,
    })
  ) {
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
  const prefix = orgScopeId ? `${orgScopeId}:` : "";
  const eventId =
    request.headers.get("x-razorpay-event-id") ??
    `${prefix}${eventType}:${paymentEntity?.id ?? "none"}`;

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

  const orderId = paymentEntity?.notes?.order_id;
  const paidAmount = paymentEntity?.amount;
  const isPaidEvent = eventType === "payment.captured" || eventType === "order.paid";
  if (isPaidEvent && orderId && typeof paidAmount === "number") {
    await recordVerifiedOrderPayment({
      admin,
      orderId,
      paidAmount,
      providerRef: paymentEntity?.id ?? eventId,
      orgScopeId,
    });
  }

  await admin
    .from("webhook_events")
    .update({ processed: true })
    .eq("provider", "razorpay")
    .eq("event_id", eventId);

  return NextResponse.json({ ok: true });
}
