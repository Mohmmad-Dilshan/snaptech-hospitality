import { NextResponse } from "next/server";
import { getServerEnv, isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { processRazorpayWebhook } from "@/lib/payments/process-webhook";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }

  const serverEnv = getServerEnv();
  if (!serverEnv.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  return processRazorpayWebhook({
    request,
    admin: createSupabaseAdminClient(),
    webhookSecret: serverEnv.RAZORPAY_WEBHOOK_SECRET,
  });
}
