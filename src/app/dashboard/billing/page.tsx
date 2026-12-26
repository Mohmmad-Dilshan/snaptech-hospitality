import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BillingCalculator } from "@/components/dashboard/billing-calculator";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { getServerEnv } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";

async function OnlinePaymentStatusBadge() {
  const [ctx, flags] = await Promise.all([
    getAuthenticatedContext(),
    getPlatformFeatureFlags(),
  ]);
  const env = getServerEnv();
  const keysReady = Boolean(
    env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET,
  );

  let orgEnabled = false;
  if (ctx?.organizationId && flags.online_payments) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("organizations")
      .select("online_payments_enabled")
      .eq("id", ctx.organizationId)
      .maybeSingle();
    orgEnabled = Boolean(data?.online_payments_enabled);
  }

  let label = "Turned Off by Admin";
  let tone = "bg-surface-subtle text-muted";
  let helper =
    "Online UPI & card checkout is currently turned off by Snaptech Admin. You can record Cash, UPI, or Card payments right inside Live Orders.";

  if (flags.online_payments && !keysReady) {
    label = "Add Razorpay Keys";
    tone = "bg-amber-50 text-amber-800 border border-amber-200";
    helper =
      "Online payments are enabled in Admin, awaiting payment gateway setup to start accepting direct UPI & card orders.";
  } else if (flags.online_payments && keysReady && orgEnabled) {
    label = "Online Pay Active";
    tone = "bg-success/10 text-success border border-success/25";
    helper =
      "Guests can pay directly with UPI or card right after placing an order. Verified payments update automatically inside Live Orders.";
  } else if (flags.online_payments && keysReady) {
    label = "Disabled for Venue";
    tone = "bg-surface-subtle text-muted";
    helper =
      "Ask Snaptech Admin to enable Online Pay for your business if you want guests to pay via UPI or card before serving.";
  }

  return (
    <div className="surface-panel rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground">Online Payments</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}>
          {label}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted">{helper}</p>
    </div>
  );
}

export default function BillingPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Billing & GST"
      subtitle="Calculate GST bills, split checks by guests, and share WhatsApp summaries."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/billing"
    >
      <div className="space-y-6">
        <BillingCalculator />

        <Suspense
          fallback={
            <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
              Checking payment status...
            </div>
          }
        >
          <OnlinePaymentStatusBadge />
        </Suspense>
      </div>
    </DashboardShell>
  );
}
