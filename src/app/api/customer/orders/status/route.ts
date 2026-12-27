import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";
import {
  normalizeOrderNumber,
  parseOrderNumbersQuery,
} from "@/modules/orders/tracked-orders";

interface RawOrderRow {
  order_number: string;
  status: string;
  payment_status: string;
  subtotal_minor_units: number | string;
  tax_minor_units: number | string;
  total_minor_units: number | string;
  created_at: string;
  updated_at: string;
  order_items?: Array<{
    item_name: string;
    quantity: number;
    line_total_minor_units: number | string;
  }> | null;
}

function serializeTrackedOrder(order: RawOrderRow, tableLabel: string | null) {
  const rawItems = order.order_items ?? [];
  return {
    orderNumber: order.order_number,
    status: order.status,
    paymentStatus: order.payment_status,
    subtotalMinorUnits: Number(order.subtotal_minor_units),
    taxMinorUnits: Number(order.tax_minor_units),
    totalMinorUnits: Number(order.total_minor_units),
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    tableLabel: tableLabel ?? undefined,
    items: rawItems.map((it) => ({
      itemName: it.item_name,
      quantity: Number(it.quantity),
      lineTotalMinorUnits: Number(it.line_total_minor_units),
    })),
  };
}

const ORDER_SELECT =
  "order_number, status, payment_status, subtotal_minor_units, tax_minor_units, total_minor_units, created_at, updated_at, order_items(item_name, quantity, line_total_minor_units)";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "UNAVAILABLE", message: "Order tracking is temporarily unavailable." } },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const rawToken = url.searchParams.get("token")?.trim() ?? "";
  const rawList = url.searchParams.get("orderNumbers");
  const batchNumbers = parseOrderNumbersQuery(rawList);
  const singleNumber = normalizeOrderNumber(url.searchParams.get("orderNumber"));

  const isBatchMode = rawList !== null;
  if (rawToken.length < 10 || (isBatchMode ? batchNumbers.length === 0 : !singleNumber)) {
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

  if (isBatchMode) {
    const { data: orderRows, error } = await admin
      .from("orders")
      .select(ORDER_SELECT)
      .eq("organization_id", qr.organization_id)
      .eq("outlet_id", qr.outlet_id)
      .in("order_number", batchNumbers);

    if (error) {
      return NextResponse.json(
        { error: { code: "QUERY_FAILED", message: "Could not load orders right now." } },
        { status: 500 },
      );
    }

    const byNumber = new Map<string, RawOrderRow>();
    for (const row of (orderRows ?? []) as RawOrderRow[]) {
      byNumber.set(row.order_number, row);
    }
    const ordered = batchNumbers
      .map((num) => byNumber.get(num))
      .filter((row): row is RawOrderRow => Boolean(row))
      .map((row) => serializeTrackedOrder(row, qr.label));

    return NextResponse.json({ orders: ordered });
  }

  const { data: order } = await admin
    .from("orders")
    .select(ORDER_SELECT)
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .eq("order_number", singleNumber!)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Order not found for this QR code." } },
      { status: 404 },
    );
  }

  return NextResponse.json({
    order: serializeTrackedOrder(order as RawOrderRow, qr.label),
  });
}
