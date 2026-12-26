import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BillingCalculator } from "@/components/dashboard/billing-calculator";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";

export default function BillingPage() {
  return (
    <DashboardShell
      sectionLabel="Management"
      title="Billing & GST"
      subtitle="Integer-paise GST calculator, split checks, and payment tracking."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/billing"
    >
      <div className="space-y-6">
        <BillingCalculator />

        <div className="surface-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">Invoice History</h2>
            <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              Awaiting payment gateway setup
            </span>
          </div>
          <p className="mt-2 text-sm text-muted">
            No invoices issued yet. Online gateway payments (Razorpay / Cashfree) are verified
            strictly through signed server-side webhooks and idempotency keys in sandbox before
            going live.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
