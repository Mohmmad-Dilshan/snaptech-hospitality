import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";

const feedbackSchema = z.object({
  token: z.string().trim().min(10),
  orderNumber: z.string().trim().regex(/^ORD-[A-Z0-9]{4,12}$/),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(400).optional(),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "UNAVAILABLE", message: "Feedback is temporarily unavailable." } },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please select a rating from 1 to 5 stars." } },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashQrToken(parsed.data.token);

  const { data: qr } = await admin
    .from("qr_codes")
    .select("id, organization_id, outlet_id, status")
    .eq("token_hash", tokenHash)
    .eq("status", "active")
    .maybeSingle();

  if (!qr) {
    return NextResponse.json(
      { error: { code: "INVALID_QR", message: "This QR code is inactive or invalid." } },
      { status: 404 },
    );
  }

  const { data: order } = await admin
    .from("orders")
    .select("id")
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .eq("order_number", parsed.data.orderNumber)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: { code: "ORDER_NOT_FOUND", message: "Order not found for this QR code." } },
      { status: 404 },
    );
  }

  // Prevent duplicate feedback submissions for the same order
  const { data: existing } = await admin
    .from("feedback")
    .select("id")
    .eq("organization_id", qr.organization_id)
    .eq("order_id", order.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, alreadySubmitted: true });
  }

  const { error: insertErr } = await admin.from("feedback").insert({
    organization_id: qr.organization_id,
    outlet_id: qr.outlet_id,
    order_id: order.id,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });

  if (insertErr) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save your rating right now." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, alreadySubmitted: false }, { status: 201 });
}
