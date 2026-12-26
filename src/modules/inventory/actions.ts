"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

export interface InventoryActionResult {
  ok: boolean;
  message: string;
}

export async function createInventoryItemAction(
  _prev: InventoryActionResult | null,
  formData: FormData,
): Promise<InventoryActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return { ok: false, message: "Please sign in to add stock items." };
  }

  const rawName = formData.get("name");
  const rawUnit = formData.get("unit");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const unit = typeof rawUnit === "string" && rawUnit.trim() ? rawUnit.trim() : "pcs";
  const qty = Math.max(0, Math.floor(Number(formData.get("quantity") ?? 0)));
  const reorder = Math.max(0, Math.floor(Number(formData.get("reorderThreshold") ?? 5)));

  if (!name) {
    return { ok: false, message: "Enter an item name (e.g. Milk, Coffee Beans, Paneer)." };
  }
  if (!Number.isFinite(qty) || !Number.isFinite(reorder)) {
    return { ok: false, message: "Enter valid whole numbers for quantity and alert level." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("inventory_items").insert({
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    name: name.slice(0, 80),
    unit: unit.slice(0, 16),
    quantity_on_hand: qty,
    reorder_threshold: reorder,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/inventory");
  return { ok: true, message: `"${name}" added to inventory.` };
}

export async function adjustInventoryStockAction(
  itemId: string,
  delta: number,
): Promise<InventoryActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }
  if (!Number.isInteger(delta) || delta === 0) {
    return { ok: false, message: "Enter a non-zero whole number adjustment." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("inventory_items")
    .select("id, name, quantity_on_hand")
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, message: "Inventory item not found." };
  }

  const nextQty = Number(existing.quantity_on_hand) + delta;
  if (nextQty < 0) {
    return { ok: false, message: `Stock cannot go below 0 for "${existing.name}".` };
  }

  const { error } = await supabase
    .from("inventory_items")
    .update({ quantity_on_hand: nextQty })
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/inventory");
  return {
    ok: true,
    message: `${existing.name}: updated to ${nextQty}.`,
  };
}

export async function deleteInventoryItemAction(
  itemId: string,
): Promise<InventoryActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("inventory_items")
    .delete()
    .eq("id", itemId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/inventory");
  return { ok: true, message: "Item removed from inventory." };
}
