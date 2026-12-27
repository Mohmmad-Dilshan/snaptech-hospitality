import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { decryptQrToken } from "@/lib/qr/token";
import { getQrEncryptionSecret } from "@/modules/qr/service";

export interface TenantRazorpayCredentials {
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
}

export interface TenantRazorpayStatus {
  globalFlagOn: boolean;
  orgToggleOn: boolean;
  connected: boolean;
  keyIdPreview: string | null;
  hasWebhookSecret: boolean;
  migrationReady: boolean;
}

/**
 * Loads a tenant's OWN Razorpay credentials decrypted strictly server-side.
 * Never falls back to any platform-level key so client money settles directly
 * into the client's bank account.
 */
export async function getTenantRazorpayCredentials(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  organizationId: string,
): Promise<TenantRazorpayCredentials | null> {
  const encryptionSecret = getQrEncryptionSecret();
  if (!encryptionSecret) return null;

  const { data, error } = await admin
    .from("organization_payment_configs")
    .select("key_id, encrypted_key_secret, encrypted_webhook_secret, is_configured")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error || !data?.is_configured || !data.key_id || !data.encrypted_key_secret) {
    return null;
  }

  const keySecret = decryptQrToken(data.encrypted_key_secret, encryptionSecret);
  if (!keySecret) return null;

  const webhookSecret = data.encrypted_webhook_secret
    ? decryptQrToken(data.encrypted_webhook_secret, encryptionSecret)
    : null;

  return {
    keyId: data.key_id,
    keySecret,
    webhookSecret,
  };
}

export function maskRazorpayKeyId(keyId: string): string {
  if (keyId.length <= 12) return keyId;
  return `${keyId.slice(0, 10)}••••${keyId.slice(-4)}`;
}

export async function getTenantRazorpayStatus(
  organizationId: string,
): Promise<TenantRazorpayStatus> {
  const admin = createSupabaseAdminClient();
  const [flagRes, orgRes, cfgRes] = await Promise.all([
    admin
      .from("platform_feature_flags")
      .select("is_enabled")
      .eq("key", "online_payments")
      .maybeSingle(),
    admin
      .from("organizations")
      .select("online_payments_enabled")
      .eq("id", organizationId)
      .maybeSingle(),
    admin
      .from("organization_payment_configs")
      .select("key_id, encrypted_webhook_secret, is_configured")
      .eq("organization_id", organizationId)
      .maybeSingle(),
  ]);

  const migrationReady = !cfgRes.error;
  const connected = Boolean(migrationReady && cfgRes.data?.is_configured && cfgRes.data.key_id);

  return {
    globalFlagOn: Boolean(flagRes.data?.is_enabled),
    orgToggleOn: Boolean(orgRes.data?.online_payments_enabled),
    connected,
    keyIdPreview: connected && cfgRes.data?.key_id ? maskRazorpayKeyId(cfgRes.data.key_id) : null,
    hasWebhookSecret: Boolean(connected && cfgRes.data?.encrypted_webhook_secret),
    migrationReady,
  };
}
