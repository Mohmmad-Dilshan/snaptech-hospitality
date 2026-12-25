import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

export default function SubscriptionPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Subscription & Entitlements"
      subtitle="Proposed monthly plans (market validation pending) — enforced server-side."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/subscription"
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {DEFAULT_PLAN_DEFINITIONS.map((plan) => (
          <div key={plan.code} className="glass-card flex flex-col justify-between rounded-2xl p-5">
            <div>
              <h2 className="text-base font-semibold text-foreground">{plan.name}</h2>
              <p className="mt-2 text-2xl font-semibold text-primary">
                {formatINR(plan.monthlyPriceMinorUnits)}
                <span className="text-xs font-normal text-muted">/mo</span>
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-muted">
                <li>Up to {plan.maxOutlets} outlet(s)</li>
                <li>Up to {plan.maxStaff} staff accounts</li>
                <li>Up to {plan.maxQrCodes} QR codes</li>
              </ul>
            </div>
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
              {plan.modules.map((mod) => (
                <span
                  key={mod}
                  className="rounded-md bg-white/75 px-2 py-0.5 text-[10px] font-semibold uppercase text-foreground border border-border/60"
                >
                  {mod}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
