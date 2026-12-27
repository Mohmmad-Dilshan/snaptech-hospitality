import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { processRazorpayWebhook } from "@/lib/payments/process-webhook";
import { getTenantRazorpayCredentials } from "@/lib/payments/tenant-razorpay";

/**
 * Per-tenant Razorpay webhook endpoint.
 * Verifies HMAC-SHA256 strictly using THAT client's own decrypted webhook secret
 * and enforces organization_id tenant isolation when marking orders paid.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ orgId: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }

  const { orgId } = await context.params;
  if (!orgId) {
    return NextResponse.json({ error: "missing_org" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const creds = await getTenantRazorpayCredentials(admin, orgId);
  if (!creds?.webhookSecret) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  return processRazorpayWebhook({
    request,
    admin,
    webhookSecret: creds.webhookSecret,
    orgScopeId: orgId,
  });
}
