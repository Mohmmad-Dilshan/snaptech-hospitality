import { randomBytes, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { addMinorUnits, toMinorUnits } from "@/lib/money";
import { hashQrToken } from "@/lib/qr/token";
import { calculateMenuLineTotal } from "@/modules/menu/pricing";
import {
  normalizePhoneKey,
  resolveMainMenuOrderMode,
} from "@/modules/crm/loyalty";
import { formatCustomerOrderNotes } from "@/modules/orders/customer-notes";
import {
  DEFAULT_ORDER_RATE_LIMIT_PER_MIN,
  clampOrderRateLimit,
  normalizeTablePin,
} from "@/modules/orders/security";

function isMatchingPin(submitted: string, expected: string): boolean {
  const a = Buffer.from(submitted, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

const customerOrderSchema = z.object({
  token: z.string().trim().min(10),
  idempotencyKey: z.string().regex(/^[a-zA-Z0-9_-]{16,128}$/),
  customerName: z.string().trim().max(80).optional(),
  customerPhone: z
    .string()
    .trim()
    .max(20)
    .optional(),
  tablePin: z.string().trim().max(10).optional(),
  notes: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, "Add at least one item to place an order."),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  const parsed = customerOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid order request.",
        },
      },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashQrToken(parsed.data.token);

  const { data: qr } = await admin
    .from("qr_codes")
    .select("id, organization_id, outlet_id, resource_type, resource_id, label, status")
    .eq("token_hash", tokenHash)
    .eq("status", "active")
    .maybeSingle();

  if (!qr) {
    return NextResponse.json(
      { error: { code: "INVALID_QR", message: "This QR code is inactive or invalid." } },
      { status: 404 },
    );
  }

  // Enforce Instagram bio / Main Menu link ordering policy server-side
  const isMainMenuLink = qr.resource_type === "menu";
  let effectiveQrLabel = qr.label;
  if (isMainMenuLink) {
    const modeRes = await admin
      .from("business_profiles")
      .select("main_menu_order_mode")
      .eq("organization_id", qr.organization_id)
      .maybeSingle();
    const mode = modeRes.error
      ? "view_only"
      : resolveMainMenuOrderMode(modeRes.data?.main_menu_order_mode);
    if (mode === "view_only") {
      return NextResponse.json(
        {
          error: {
            code: "VIEW_ONLY_MENU",
            message:
              "This menu link is view-only. Please scan a table or room QR at the venue to place an order.",
          },
        },
        { status: 403 },
      );
    }
    const cleanPhone = normalizePhoneKey(parsed.data.customerPhone);
    if (!parsed.data.customerName || parsed.data.customerName.trim().length < 2 || !cleanPhone) {
      return NextResponse.json(
        {
          error: {
            code: "CONTACT_REQUIRED",
            message: "Name and a valid 10-digit mobile number are required for takeaway orders.",
          },
        },
        { status: 400 },
      );
    }
    effectiveQrLabel = `TAKEAWAY · ${qr.label}`;
  }

  // Load optional Table PIN & per-minute anti-spam limit (graceful fallback before migration 0018)
  const securityRes = await admin
    .from("business_profiles")
    .select("table_pin_enabled, table_pin_code, order_rate_limit_per_min")
    .eq("organization_id", qr.organization_id)
    .maybeSingle();

  const rateLimitPerMin = securityRes.error
    ? DEFAULT_ORDER_RATE_LIMIT_PER_MIN
    : clampOrderRateLimit(securityRes.data?.order_rate_limit_per_min);

  const tablePinEnabled = Boolean(!securityRes.error && securityRes.data?.table_pin_enabled);
  const expectedPin = securityRes.error ? "" : normalizeTablePin(securityRes.data?.table_pin_code);

  // Enforce optional 4-digit Table PIN on dine-in / room / counter QRs
  if (!isMainMenuLink && tablePinEnabled && expectedPin) {
    const submittedPin = normalizeTablePin(parsed.data.tablePin);
    if (!submittedPin || !isMatchingPin(submittedPin, expectedPin)) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_TABLE_PIN",
            message: "Invalid or missing 4-digit Table PIN. Ask our staff for today's PIN.",
          },
        },
        { status: 403 },
      );
    }
  }

  // Idempotency check: return existing order before counting rate limit
  const { data: existingOrder } = await admin
    .from("orders")
    .select("id, order_number, status, total_minor_units")
    .eq("organization_id", qr.organization_id)
    .eq("idempotency_key", parsed.data.idempotencyKey)
    .maybeSingle();

  if (!existingOrder) {
    // DB-backed sliding 60s anti-spam rate limit scoped per table/QR label
    const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
    let countQuery = admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", qr.organization_id)
      .neq("status", "cancelled")
      .gte("created_at", oneMinuteAgo);

    if (qr.resource_type === "table" && qr.resource_id) {
      countQuery = countQuery.eq("table_id", qr.resource_id);
    } else {
      countQuery = countQuery.ilike("customer_notes", `[${effectiveQrLabel}]%`);
    }

    const recentRes = await countQuery;
    if (!recentRes.error && (recentRes.count ?? 0) >= rateLimitPerMin) {
      return NextResponse.json(
        {
          error: {
            code: "TOO_MANY_REQUESTS",
            message:
              "Too many orders placed from this QR in a minute. Please wait a moment or ask our staff.",
          },
        },
        { status: 429 },
      );
    }
  }

  if (existingOrder) {
    return NextResponse.json({
      order: {
        id: existingOrder.id,
        orderNumber: existingOrder.order_number,
        status: existingOrder.status,
        totalMinorUnits: Number(existingOrder.total_minor_units),
      },
      duplicatePrevented: true,
    });
  }

  // Fetch authoritative menu item prices & availability from DB
  const itemIds = parsed.data.items.map((i) => i.menuItemId);
  const { data: dbItems, error: itemsErr } = await admin
    .from("menu_items")
    .select("id, name, base_price_minor_units, tax_rate_basis_points, is_available")
    .eq("organization_id", qr.organization_id)
    .eq("outlet_id", qr.outlet_id)
    .in("id", itemIds);

  if (itemsErr || !dbItems || dbItems.length === 0) {
    return NextResponse.json(
      { error: { code: "ITEMS_NOT_FOUND", message: "Selected items are no longer available." } },
      { status: 400 },
    );
  }

  const itemMap = new Map(dbItems.map((row) => [row.id, row]));
  let subtotal = toMinorUnits(0);
  let taxTotal = toMinorUnits(0);
  let grandTotal = toMinorUnits(0);

  const computedItems: Array<{
    menuItemId: string;
    itemName: string;
    unitPriceMinorUnits: number;
    quantity: number;
    taxRateBasisPoints: number;
    lineSubtotalMinorUnits: number;
    lineTaxMinorUnits: number;
    lineTotalMinorUnits: number;
  }> = [];

  for (const requested of parsed.data.items) {
    const dbItem = itemMap.get(requested.menuItemId);
    if (!dbItem) {
      return NextResponse.json(
        { error: { code: "ITEM_MISSING", message: "One of the items could not be found." } },
        { status: 400 },
      );
    }

    let line;
    try {
      line = calculateMenuLineTotal({
        itemName: dbItem.name,
        isAvailable: dbItem.is_available,
        unitPriceMinorUnits: Number(dbItem.base_price_minor_units),
        modifierDeltasMinorUnits: [],
        quantity: requested.quantity,
        taxRateBasisPoints: dbItem.tax_rate_basis_points,
      });
    } catch (err) {
      return NextResponse.json(
        {
          error: {
            code: "ITEM_UNAVAILABLE",
            message: err instanceof Error ? err.message : "Item unavailable.",
          },
        },
        { status: 409 },
      );
    }

    subtotal = addMinorUnits(subtotal, line.subtotalMinorUnits);
    taxTotal = addMinorUnits(taxTotal, line.taxMinorUnits);
    grandTotal = addMinorUnits(grandTotal, line.totalMinorUnits);

    computedItems.push({
      menuItemId: dbItem.id,
      itemName: dbItem.name,
      unitPriceMinorUnits: Number(dbItem.base_price_minor_units),
      quantity: requested.quantity,
      taxRateBasisPoints: dbItem.tax_rate_basis_points,
      lineSubtotalMinorUnits: line.subtotalMinorUnits,
      lineTaxMinorUnits: line.taxMinorUnits,
      lineTotalMinorUnits: line.totalMinorUnits,
    });
  }

  const orderNumber = `ORD-${randomBytes(3).toString("hex").toUpperCase()}`;
  let orderSource: "room_qr" | "online" | "table_qr" = "table_qr";
  if (qr.resource_type === "room") {
    orderSource = "room_qr";
  } else if (isMainMenuLink) {
    orderSource = "online";
  }
  const normalizedCustomerPhone =
    normalizePhoneKey(parsed.data.customerPhone) || parsed.data.customerPhone;

  const { data: order, error: orderErr } = await admin
    .from("orders")
    .insert({
      organization_id: qr.organization_id,
      outlet_id: qr.outlet_id,
      table_id: qr.resource_type === "table" ? qr.resource_id : null,
      order_number: orderNumber,
      idempotency_key: parsed.data.idempotencyKey,
      order_source: orderSource,
      status: "pending",
      payment_status: "unpaid",
      subtotal_minor_units: subtotal,
      tax_minor_units: taxTotal,
      total_minor_units: grandTotal,
      customer_notes: formatCustomerOrderNotes({
        qrLabel: effectiveQrLabel,
        customerName: parsed.data.customerName,
        customerPhone: normalizedCustomerPhone,
        notes: parsed.data.notes,
      }),
    })
    .select("id, order_number, status, payment_status, total_minor_units, created_at, updated_at")
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: { code: "ORDER_FAILED", message: orderErr?.message ?? "Could not create order." } },
      { status: 500 },
    );
  }

  const { data: insertedItems } = await admin
    .from("order_items")
    .insert(
      computedItems.map((item) => ({
        organization_id: qr.organization_id,
        order_id: order.id,
        menu_item_id: item.menuItemId,
        item_name: item.itemName,
        unit_price_minor_units: item.unitPriceMinorUnits,
        quantity: item.quantity,
        tax_rate_basis_points: item.taxRateBasisPoints,
        line_subtotal_minor_units: item.lineSubtotalMinorUnits,
        line_tax_minor_units: item.lineTaxMinorUnits,
        line_total_minor_units: item.lineTotalMinorUnits,
      })),
    )
    .select("id");

  await admin.from("order_status_history").insert({
    organization_id: qr.organization_id,
    order_id: order.id,
    from_status: null,
    to_status: "pending",
    reason: `Submitted via ${qr.label}`,
  });

  if (insertedItems && insertedItems.length > 0) {
    await admin.from("kitchen_order_items").insert(
      insertedItems.map((it) => ({
        organization_id: qr.organization_id,
        order_id: order.id,
        order_item_id: it.id,
        kds_status: "new",
        priority: "normal",
      })),
    );
  }

  return NextResponse.json(
    {
      order: {
        id: order.id,
        orderNumber: order.order_number,
        status: order.status,
        paymentStatus: order.payment_status,
        subtotalMinorUnits: subtotal,
        taxMinorUnits: taxTotal,
        totalMinorUnits: Number(order.total_minor_units),
        createdAt: order.created_at,
        updatedAt: order.updated_at,
        tableLabel: qr.label,
        items: computedItems.map((it) => ({
          itemName: it.itemName,
          quantity: it.quantity,
          lineTotalMinorUnits: it.lineTotalMinorUnits,
        })),
      },
      duplicatePrevented: false,
    },
    { status: 201 },
  );
}
