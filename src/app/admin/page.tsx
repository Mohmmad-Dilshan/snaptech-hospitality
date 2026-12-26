import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { formatINR } from "@/lib/money";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

function AdminDeniedCard() {
  return (
    <div className="glass-panel mx-auto max-w-lg rounded-3xl p-8 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-warning/10 text-warning">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-foreground">Platform Admin Access Required</h2>
      <p className="text-sm text-muted">
        Restricted strictly to <strong>SnapTech Digital internal administrators</strong>.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/login" className="rounded-full bg-primary px-5 py-2 text-xs font-semibold text-white">
          Sign in
        </Link>
        <Link href="/admin/security" className="rounded-full border border-primary/25 bg-primary/10 px-5 py-2 text-xs font-semibold text-primary">
          Verify / Setup 2FA
        </Link>
        <Link href="/dashboard" className="rounded-full border border-border bg-white/80 px-5 py-2 text-xs font-medium text-foreground">
          Business Dashboard
        </Link>
      </div>
    </div>
  );
}

async function AdminOverviewContent() {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return <AdminDeniedCard />;

  const admin = createSupabaseAdminClient();
  const [totalRes, activeRes, suspendedRes, ordersRes] = await Promise.all([
    admin.from("organizations").select("id", { count: "exact", head: true }),
    admin.from("organizations").select("id", { count: "exact", head: true }).eq("status", "active"),
    admin.from("organizations").select("id", { count: "exact", head: true }).eq("status", "suspended"),
    admin.from("orders").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Organizations", value: totalRes.count ?? 0, href: "/admin/organizations" },
          { label: "Active Businesses", value: activeRes.count ?? 0, href: "/admin/organizations" },
          { label: "Suspended", value: suspendedRes.count ?? 0, href: "/admin/organizations" },
          { label: "Platform Orders", value: ordersRes.count ?? 0, href: "/admin/audit-logs" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href} className="glass-card rounded-2xl p-5">
            <p className="text-xs font-medium text-muted">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold text-foreground">{stat.value}</p>
          </Link>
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
      title="Platform Overview"
      subtitle="Master SnapTech Digital control panel."
      navItems={SUPER_ADMIN_NAV}
      activeHref="/admin"
      showTrialCard={false}
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Checking permissions...</div>}>
        <AdminOverviewContent />
      </Suspense>
    </DashboardShell>
  );
}
