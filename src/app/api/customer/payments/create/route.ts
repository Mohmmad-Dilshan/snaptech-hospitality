import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv, isSupabaseConfigured } from "@/config/env";
import { resolveActiveQrByToken } from "@/modules/qr/lookup";

const createPaymentSchema = z.object({
  token: z.string().min(10),
  orderNumber: z.string().min(3).max(60),
});

function errorJson(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return errorJson("UNCONFIGURED", "Service unavailable.", 503);
  }

  const serverEnv = getServerEnv();
  if (!serverEnv.RAZORPAY_KEY_ID || !serverEnv.RAZORPAY_KEY_SECRET) {
    return errorJson(
      "PAYMENTS_NOT_CONFIGURED",
      "Online payments are not configured yet.",
      503,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson("INVALID_JSON", "Invalid request body.", 400);
  }

  const parsed = createPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson("INVALID_INPUT", "Missing token or order number.", 400);
  }

  const { admin, qr } = await resolveActiveQrByToken(parsed.data.token);
  if (!qr) {
    return errorJson("INVALID_QR", "Invalid or expired QR code.", 404);
  }

  const [flagRes, orgRes, orderRes] = await Promise.all([
    admin
      .from("platform_feature_flags")
      .select("is_enabled")
      .eq("key", "online_payments")
      .maybeSingle(),
    admin
      .from("organizations")
      .select("online_payments_enabled")
      .eq("id", qr.organization_id)
      .maybeSingle(),
    admin
      .from("orders")
      .select("id, order_number, total_minor_units, payment_status, status")
      .eq("organization_id", qr.organization_id)
      .eq("outlet_id", qr.outlet_id)
      .eq("order_number", parsed.data.orderNumber)
      .maybeSingle(),
  ]);

  if (!flagRes.data?.is_enabled || !orgRes.data?.online_payments_enabled) {
    return errorJson(
      "PAYMENTS_DISABLED",
      "Online payments are currently turned off for this venue.",
      503,
    );
  }

  const order = orderRes.data;
  if (!order) {
    return errorJson("ORDER_NOT_FOUND", "Order not found.", 404);
  }
  if (order.payment_status === "paid") {
    return errorJson("ALREADY_PAID", "This order is already paid.", 409);
  }
  if (order.status === "cancelled") {
    return errorJson("CANCELLED", "Cancelled orders cannot be paid online.", 400);
  }

  const amountPaise = Number(order.total_minor_units);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return errorJson("INVALID_AMOUNT", "Order total is invalid.", 400);
  }

  const authHeader = Buffer.from(
    `${serverEnv.RAZORPAY_KEY_ID}:${serverEnv.RAZORPAY_KEY_SECRET}`,
    "utf8",
  ).toString("base64");

  const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: order.order_number,
      notes: {
        order_id: order.id,
        order_number: order.order_number,
        organization_id: qr.organization_id,
      },
    }),
  });

  if (!rzpRes.ok) {
    return errorJson("GATEWAY_ERROR", "Could not start online payment. Please pay at counter.", 502);
  }

  const rzpOrder = (await rzpRes.json()) as { id?: string; amount?: number; currency?: string };
  if (!rzpOrder.id) {
    return errorJson("GATEWAY_ERROR", "Unexpected gateway response.", 502);
  }

  return NextResponse.json({
    keyId: serverEnv.RAZORPAY_KEY_ID,
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount ?? amountPaise,
    currency: rzpOrder.currency ?? "INR",
    orderNumber: order.order_number,
  });
}
