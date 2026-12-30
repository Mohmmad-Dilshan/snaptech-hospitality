"use server";

import { revalidatePath } from "next/cache";
import type { OrderStatus } from "@/config/app";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { canTransitionOrderStatus } from "@/modules/orders/lifecycle";

export interface OrderUpdateResult {
  ok: boolean;
  message: string;
}

export async function updateOrderStatusAction(
  orderId: string,
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
): Promise<OrderUpdateResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  if (!canTransitionOrderStatus(fromStatus, toStatus)) {
    return {
      ok: false,
      message: `Cannot move order from "${fromStatus}" to "${toStatus}".`,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("orders")
    .update({ status: toStatus })
    .eq("id", orderId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await supabase.from("order_status_history").insert({
    organization_id: ctx.organizationId,
    order_id: orderId,
    from_status: fromStatus,
    to_status: toStatus,
    changed_by: ctx.userId,
  });

  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/kitchen");
  revalidatePath("/dashboard");
  return { ok: true, message: `Order moved to ${toStatus}.` };
}

export async function markOrderPaidAction(
  orderId: string,
  method: "cash" | "upi" | "card",
): Promise<OrderUpdateResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id, outlet_id, total_minor_units, payment_status")
    .eq("id", orderId)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!order) {
    return { ok: false, message: "Order not found." };
  }
  if (order.payment_status === "paid") {
    return { ok: true, message: "Order is already marked paid." };
  }

  const { error: payErr } = await supabase.from("payments").insert({
    organization_id: ctx.organizationId,
    outlet_id: order.outlet_id,
    order_id: order.id,
    method,
    status: "verified",
    amount_minor_units: order.total_minor_units,
    webhook_verified: false,
    idempotency_key: `manual_${order.id}_${method}`,
    recorded_by: ctx.userId,
  });

  if (payErr) {
    return { ok: false, message: payErr.message };
  }

  const { error: ordErr } = await supabase
    .from("orders")
    .update({ payment_status: "paid" })
    .eq("id", order.id)
    .eq("organization_id", ctx.organizationId);

  if (ordErr) {
    return { ok: false, message: ordErr.message };
  }

  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard");
  return { ok: true, message: `Payment recorded via ${method.toUpperCase()}.` };
}

export async function markTableOrdersPaidAction(
  orderIds: string[],
  method: "cash" | "upi" | "card",
): Promise<OrderUpdateResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Unauthorized." };
  }
  const uniqueIds = Array.from(new Set(orderIds.filter(Boolean))).slice(0, 50);
  if (uniqueIds.length === 0) {
    return { ok: false, message: "No unpaid orders selected." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: orders, error: fetchErr } = await supabase
    .from("orders")
    .select("id, outlet_id, total_minor_units, payment_status, status")
    .eq("organization_id", ctx.organizationId)
    .in("id", uniqueIds);

  if (fetchErr || !orders) {
    return { ok: false, message: fetchErr?.message ?? "Could not load table orders." };
  }

  const unpaid = orders.filter(
    (o) => o.status !== "cancelled" && o.payment_status !== "paid",
  );
  if (unpaid.length === 0) {
    return { ok: true, message: "All selected orders are already paid." };
  }

  const paymentRows = unpaid.map((order) => ({
    organization_id: ctx.organizationId,
    outlet_id: order.outlet_id,
    order_id: order.id,
    method,
    status: "verified",
    amount_minor_units: order.total_minor_units,
    webhook_verified: false,
    idempotency_key: `manual_${order.id}_${method}`,
    recorded_by: ctx.userId,
  }));

  const { error: payErr } = await supabase.from("payments").insert(paymentRows);
  if (payErr) {
    return { ok: false, message: payErr.message };
  }

  const { error: updErr } = await supabase
    .from("orders")
    .update({ payment_status: "paid" })
    .eq("organization_id", ctx.organizationId)
    .in(
      "id",
      unpaid.map((o) => o.id),
    );

  if (updErr) {
    return { ok: false, message: updErr.message };
  }

  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard");
  return {
    ok: true,
    message: `Settled ${unpaid.length} order${unpaid.length === 1 ? "" : "s"} via ${method.toUpperCase()}.`,
  };
}

export async function resolveServiceRequestAction(
  requestId: string,
): Promise<OrderUpdateResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("table_service_requests")
    .update({
      status: "resolved",
      resolved_by: ctx.userId,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/orders");
  return { ok: true, message: "Service alert cleared." };
}
