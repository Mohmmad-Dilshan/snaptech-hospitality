"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { TABLE_STATES, type TableState } from "@/config/app";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

const tableSchema = z.object({
  tableNumber: z.string().trim().min(1, "Table number is required.").max(20),
  label: z.string().trim().max(40).optional(),
  capacity: z.coerce.number().int().min(1).max(50).default(4),
});

export interface TableActionResult {
  ok: boolean;
  message: string;
}

export async function createTableAction(
  _prev: TableActionResult | null,
  formData: FormData,
): Promise<TableActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId || !ctx.outletId) {
    return {
      ok: false,
      message: "Please sign in and complete onboarding before adding tables.",
    };
  }

  const parsed = tableSchema.safeParse({
    tableNumber: formData.get("tableNumber"),
    label: formData.get("label") || undefined,
    capacity: formData.get("capacity") || 4,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid table details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("dining_tables").insert({
    organization_id: ctx.organizationId,
    outlet_id: ctx.outletId,
    table_number: parsed.data.tableNumber,
    label: parsed.data.label || null,
    capacity: parsed.data.capacity,
    state: "available",
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/qr");
  revalidatePath("/dashboard");
  return { ok: true, message: `Table "${parsed.data.tableNumber}" created.` };
}

export async function updateTableAction(
  tableId: string,
  formData: FormData,
): Promise<TableActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const parsed = tableSchema.safeParse({
    tableNumber: formData.get("tableNumber"),
    label: formData.get("label") || undefined,
    capacity: formData.get("capacity") || 4,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid table details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("dining_tables")
    .update({
      table_number: parsed.data.tableNumber,
      label: parsed.data.label || null,
      capacity: parsed.data.capacity,
    })
    .eq("id", tableId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/qr");
  return { ok: true, message: `Table "${parsed.data.tableNumber}" updated.` };
}

export async function updateTableStateAction(
  tableId: string,
  nextState: TableState,
): Promise<TableActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }
  if (!TABLE_STATES.includes(nextState)) {
    return { ok: false, message: "Invalid table state." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("dining_tables")
    .update({ state: nextState })
    .eq("id", tableId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/tables");
  return { ok: true, message: "Table state updated." };
}

export async function deleteTableAction(tableId: string): Promise<TableActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("dining_tables")
    .delete()
    .eq("id", tableId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/qr");
  revalidatePath("/dashboard");
  return { ok: true, message: "Table deleted." };
}
