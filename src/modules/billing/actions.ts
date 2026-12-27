"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { encryptQrToken } from "@/lib/qr/token";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";
import { getQrEncryptionSecret } from "@/modules/qr/service";

export interface BillingActionResult {
  ok: boolean;
  message: string;
}

function readField(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

async function authorizePaymentOwner() {
  const flags = await getPlatformFeatureFlags();
  if (!flags.online_payments) {
    return {
      ok: false as const,
      message: "Online payments are currently turned off by Snaptech Admin.",
    };
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false as const, message: "Workspace not found." };
  }

  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return {
      ok: false as const,
      message: "Only the business Owner or Admin can connect payment keys.",
    };
  }

  return { ok: true as const, ctx };
}

export async function saveTenantRazorpayConfigAction(
  formData: FormData,
): Promise<BillingActionResult> {
  const auth = await authorizePaymentOwner();
  if (!auth.ok) return auth;

  const encryptionSecret = getQrEncryptionSecret();
  if (!encryptionSecret) {
    return {
      ok: false,
      message: "Server encryption key missing (set QR_TOKEN_SECRET on your server).",
    };
  }

  const keyId = readField(formData, "keyId");
  const keySecret = readField(formData, "keySecret");
  const webhookSecret = readField(formData, "webhookSecret");

  if (!keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) {
    return {
      ok: false,
      message: "Key ID must start with rzp_test_ or rzp_live_ from your Razorpay Dashboard.",
    };
  }

  if (keySecret.length < 12) {
    return { ok: false, message: "Enter your full Razorpay Key Secret." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("organization_payment_configs").upsert(
    {
      organization_id: auth.ctx.organizationId,
      provider: "razorpay",
      key_id: keyId,
      encrypted_key_secret: encryptQrToken(keySecret, encryptionSecret),
      encrypted_webhook_secret: webhookSecret
        ? encryptQrToken(webhookSecret, encryptionSecret)
        : null,
      is_configured: true,
      updated_by: auth.ctx.userId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "organization_id" },
  );

  if (error) {
    return {
      ok: false,
      message: "Run migration 0013_tenant_razorpay_settings.sql in Supabase first.",
    };
  }

  await admin.from("audit_logs").insert({
    organization_id: auth.ctx.organizationId,
    actor_user_id: auth.ctx.userId,
    action: "payment_gateway.connected",
    entity_type: "organization_payment_config",
    entity_id: auth.ctx.organizationId,
    metadata: {
      provider: "razorpay",
      mode: keyId.startsWith("rzp_live_") ? "live" : "test",
      has_webhook_secret: Boolean(webhookSecret),
    },
  });

  revalidatePath("/dashboard/billing");
  return {
    ok: true,
    message: "Your Razorpay account is connected securely (AES-256-GCM encrypted). All payments go directly to you.",
  };
}

export async function disconnectTenantRazorpayAction(): Promise<BillingActionResult> {
  const auth = await authorizePaymentOwner();
  if (!auth.ok) return auth;

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("organization_payment_configs")
    .delete()
    .eq("organization_id", auth.ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    organization_id: auth.ctx.organizationId,
    actor_user_id: auth.ctx.userId,
    action: "payment_gateway.disconnected",
    entity_type: "organization_payment_config",
    entity_id: auth.ctx.organizationId,
    metadata: { provider: "razorpay" },
  });

  revalidatePath("/dashboard/billing");
  return { ok: true, message: "Razorpay keys removed from your workspace." };
}
