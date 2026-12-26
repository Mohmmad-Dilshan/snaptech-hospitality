import { Check, Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

export default function SubscriptionPage() {
  return (
    <DashboardShell
      sectionLabel="Settings"
      title="Plan & Free Trial"
      subtitle="Every new business gets 30 days free with all features unlocked."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/subscription"
    >
      <div className="space-y-6">
        <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 border-primary/20 bg-primary-soft/40">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              30-Day Free Trial Active
            </div>
            <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground">
              All features are free for your first month.
            </h2>
            <p className="mt-1 text-sm text-muted">
              No card required. Choose a plan below only after your trial ends.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEFAULT_PLAN_DEFINITIONS.map((plan) => {
            const featured = plan.code === "professional";
            return (
              <div
                key={plan.code}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  featured
                    ? "border-primary bg-admin-bg text-white shadow-lg"
                    : "border-border bg-surface text-foreground"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold">{plan.name}</h3>
                    {featured && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tabular-nums">
                    {formatINR(plan.monthlyPriceMinorUnits).replace(".00", "")}
                    <span className={`ml-1 text-xs font-normal ${featured ? "text-white/60" : "text-muted"}`}>
                      /mo
                    </span>
                  </p>
                  <p className={`mt-1 text-[11px] font-semibold ${featured ? "text-emerald-300" : "text-primary"}`}>
                    First 30 days free
                  </p>
                  <ul className={`mt-4 space-y-2 text-xs ${featured ? "text-white/80" : "text-muted"}`}>
                    <li className="flex items-center gap-2">
                      <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-emerald-400" : "text-primary"}`} />
                      Up to {plan.maxOutlets} {plan.maxOutlets === 1 ? "outlet" : "outlets"}
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-emerald-400" : "text-primary"}`} />
                      Up to {plan.maxStaff} staff accounts
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className={`h-3.5 w-3.5 shrink-0 ${featured ? "text-emerald-400" : "text-primary"}`} />
                      Up to {plan.maxQrCodes} QR codes
                    </li>
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
