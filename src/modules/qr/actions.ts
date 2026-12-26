"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

export interface QrActionResult {
  ok: boolean;
  message: string;
}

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
