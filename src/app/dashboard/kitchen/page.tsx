import { Shield } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { KDS_WORKFLOW_STEPS } from "@/modules/orders/lifecycle";

export default function KitchenPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Kitchen Display System (KDS)"
      subtitle="Tablet-optimized live queue with station routing and zero financial exposure."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/kitchen"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-foreground">
          <Shield className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Least-privilege enforced: Kitchen staff only see order items, modifiers, notes, and prep
            timers—never revenue, billing totals, or subscription settings.
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {KDS_WORKFLOW_STEPS.map((lane) => (
            <section key={lane.key} className="glass-panel flex min-h-64 flex-col rounded-2xl p-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <h2 className="text-sm font-semibold text-foreground">{lane.label}</h2>
                <span className="rounded-md bg-white/80 px-2 py-0.5 text-xs font-semibold text-muted">
                  0
                </span>
              </div>
              <div className="flex flex-1 items-center justify-center px-2 py-8 text-center text-xs text-muted">
                Waiting for live Supabase Realtime tickets
              </div>
            </section>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
