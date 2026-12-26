import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { hashQrToken } from "@/lib/qr/token";

export interface ActiveQrContext {
  id: string;
  organization_id: string;
  outlet_id: string;
  label: string;
  status: string;
}

/**
 * Resolves an active QR record strictly via its SHA-256 token hash.
 */
export async function resolveActiveQrByToken(
  rawToken: string,
): Promise<{
  admin: ReturnType<typeof createSupabaseAdminClient>;
  qr: ActiveQrContext | null;
}> {
  const admin = createSupabaseAdminClient();
  const tokenHash = hashQrToken(rawToken);
  const { data: qr } = await admin
    .from("qr_codes")
    .select("id, organization_id, outlet_id, label, status")
    .eq("token_hash", tokenHash)
    .eq("status", "active")
    .maybeSingle();

  return { admin, qr: (qr as ActiveQrContext | null) ?? null };
}
