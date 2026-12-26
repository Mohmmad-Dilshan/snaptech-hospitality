import { Check, Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

export default function SubscriptionPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Plan & Free Trial"
      subtitle="Every new business gets 1 full month free with all features unlocked."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/subscription"
    >
      <div className="space-y-6">
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              30-Day Free Trial Included
            </div>
            <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground">
              All features are free for your first month.
            </h2>
            <p className="mt-1 text-sm text-muted">
              No card required. Choose a plan below only after your trial ends.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DEFAULT_PLAN_DEFINITIONS.map((plan) => (
            <div
              key={plan.code}
              className="glass-card flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {formatINR(plan.monthlyPriceMinorUnits).replace(".00", "")}
                  <span className="ml-1 text-xs font-normal text-muted">/mo</span>
                </p>
                <p className="mt-1 text-[11px] font-medium text-primary">
                  First 30 days free
                </p>
                <ul className="mt-4 space-y-2 text-xs text-muted">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-success" />
                    Up to {plan.maxOutlets} {plan.maxOutlets === 1 ? "outlet" : "outlets"}
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-success" />
                    Up to {plan.maxStaff} staff accounts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-success" />
                    Up to {plan.maxQrCodes} QR codes
                  </li>
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
