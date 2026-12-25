import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BillingCalculator } from "@/components/dashboard/billing-calculator";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function BillingPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Billing & Payments"
      subtitle="Integer-paise GST invoices, split bills, and webhook-verified payment tracking."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/billing"
    >
      <div className="space-y-6">
        <BillingCalculator />

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-semibold text-foreground">No invoices issued yet</h2>
          <p className="mt-1 text-sm text-muted">
            Payment gateway integrations (Razorpay / Cashfree) will be verified strictly through
            signed server-side webhooks and idempotency keys in sandbox before going live.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
