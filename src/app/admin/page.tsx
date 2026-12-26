import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import {
  DashboardShell,
  type SidebarNavItem,
} from "@/components/dashboard/dashboard-shell";
import { formatINR } from "@/lib/money";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { isSupabaseConfigured } from "@/config/env";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

const ADMIN_NAV_ITEMS: readonly SidebarNavItem[] = [
  { label: "Overview", href: "/admin", group: "Platform" },
  { label: "Organizations", href: "/admin", group: "Platform" },
  { label: "Plans & Trials", href: "/admin", group: "Billing" },
  { label: "Invoices", href: "/admin", group: "Billing" },
  { label: "Audit Logs", href: "/admin", group: "Security" },
];

async function AdminLiveContent() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-3xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-warning/10 text-warning">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Platform Admin Sign In Required</h2>
        <p className="text-sm text-muted">
          This area is strictly for <strong>SnapTech Digital internal administrators</strong> — not
          restaurant or hotel owners.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login" className="rounded-full bg-primary px-5 py-2 text-xs font-semibold text-white">
            Sign in
          </Link>
          <Link href="/dashboard" className="rounded-full border border-border bg-white/80 px-5 py-2 text-xs font-medium text-foreground">
            Go to Business Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-3xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Access Restricted</h2>
        <p className="text-sm text-muted">
          Your account (<strong>{user.email}</strong>) is a business user, not a SnapTech Digital
          Super Admin.
        </p>
        <Link href="/dashboard" className="inline-flex rounded-full bg-primary px-5 py-2 text-xs font-semibold text-white">
          Return to Business Dashboard
        </Link>
      </div>
    );
  }

  const { count: orgCount } = await supabase
    .from("organizations")
    .select("id", { count: "exact", head: true });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Organizations", value: String(orgCount ?? 0) },
          { label: "30-Day Free Trials", value: String(orgCount ?? 0) },
          { label: "MRR", value: "₹0.00" },
          { label: "Open Tickets", value: "0" },
        ].map((stat) => (
          <div key={stat.label} className="glass-card rounded-2xl p-5">
            <p className="text-xs font-medium text-muted">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="glass-panel rounded-3xl p-6">
        <h2 className="text-base font-semibold text-foreground">Subscription Plan Tiers</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="py-2.5 pr-4">Plan</th>
                <th className="py-2.5 pr-4">Monthly</th>
                <th className="py-2.5 pr-4">Outlets</th>
                <th className="py-2.5 pr-4">Staff</th>
                <th className="py-2.5">QR Codes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {DEFAULT_PLAN_DEFINITIONS.map((plan) => (
                <tr key={plan.code}>
                  <td className="py-3 pr-4 font-medium text-foreground">{plan.name}</td>
                  <td className="py-3 pr-4 text-foreground">
                    {formatINR(plan.monthlyPriceMinorUnits)}
                  </td>
                  <td className="py-3 pr-4 text-muted">{plan.maxOutlets}</td>
                  <td className="py-3 pr-4 text-muted">{plan.maxStaff}</td>
                  <td className="py-3 text-muted">{plan.maxQrCodes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <DashboardShell
      sectionLabel="Super Admin"
      title="Platform Control Panel"
      subtitle="Internal SnapTech Digital administration."
      navItems={ADMIN_NAV_ITEMS}
      activeHref="/admin"
      showTrialCard={false}
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Checking permissions...</div>}>
        <AdminLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
