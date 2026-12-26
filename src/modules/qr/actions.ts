"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

export interface QrActionResult {
  ok: boolean;
  message: string;
}

const renameSchema = z.string().trim().min(1, "Label is required.").max(80);

export async function setQrStatusAction(
  qrId: string,
  nextStatus: "active" | "revoked",
): Promise<QrActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("qr_codes")
    .update({
      status: nextStatus,
      revoked_at: nextStatus === "revoked" ? new Date().toISOString() : null,
    })
    .eq("id", qrId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/qr");
  return { ok: true, message: `QR code marked ${nextStatus}.` };
}

export async function renameQrAction(
  qrId: string,
  nextLabel: string,
): Promise<QrActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const parsed = renameSchema.safeParse(nextLabel);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid label." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("qr_codes")
    .update({ label: parsed.data })
    .eq("id", qrId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/qr");
  return { ok: true, message: `Renamed to "${parsed.data}".` };
}

export async function deleteQrAction(qrId: string): Promise<QrActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Unauthorized." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("qr_codes")
    .delete()
    .eq("id", qrId)
    .eq("organization_id", ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/qr");
  revalidatePath("/dashboard");
  return { ok: true, message: "QR code deleted." };
}
