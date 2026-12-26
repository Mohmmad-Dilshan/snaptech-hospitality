import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "UNAVAILABLE", message: "Order tracking is temporarily unavailable." } },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const rawToken = url.searchParams.get("token")?.trim() ?? "";
  const orderNumber = url.searchParams.get("orderNumber")?.trim().toUpperCase() ?? "";

  if (rawToken.length < 10 || !/^ORD-[A-Z0-9]{4,12}$/.test(orderNumber)) {
    return NextResponse.json(
      { error: { code: "INVALID_QUERY", message: "Valid QR token and order number are required." } },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashQrToken(rawToken);

  const { data: qr } = await admin
    .from("qr_codes")
    .select("id, organization_id, outlet_id, label, status")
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
    .select(
      "order_number, status, payment_status, subtotal_minor_units, tax_minor_units, total_minor_units, created_at, updated_at, order_items(item_name, quantity, line_total_minor_units)",
    )
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Order not found for this QR code." } },
      { status: 404 },
    );
  }

  const rawItems = (order.order_items ?? []) as Array<{
    item_name: string;
    quantity: number;
    line_total_minor_units: number | string;
  }>;

  return NextResponse.json({
    order: {
      orderNumber: order.order_number,
      status: order.status,
      paymentStatus: order.payment_status,
      subtotalMinorUnits: Number(order.subtotal_minor_units),
      taxMinorUnits: Number(order.tax_minor_units),
      totalMinorUnits: Number(order.total_minor_units),
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      tableLabel: qr.label,
      items: rawItems.map((it) => ({
        itemName: it.item_name,
        quantity: Number(it.quantity),
        lineTotalMinorUnits: Number(it.line_total_minor_units),
      })),
    },
  });
}
