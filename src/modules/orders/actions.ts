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
