import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  ClipboardList,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { formatINR } from "@/lib/money";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

function AdminDeniedCard() {
  return (
    <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-bold text-foreground">Platform Admin Verification Required</h2>
      <p className="text-sm text-muted">
        Restricted strictly to <strong>SnapTech Digital internal administrators</strong> with TOTP
        two-factor authentication (AAL2) enabled.
      </p>
      <div className="flex flex-wrap justify-center gap-2.5 pt-2">
        <Link href="/login" className="btn-dark !py-2 !text-xs">
          Sign in
        </Link>
        <Link href="/admin/security" className="btn-primary !py-2 !text-xs">
          Verify / Setup 2FA
        </Link>
        <Link href="/dashboard" className="btn-secondary !py-2 !text-xs">
          Business App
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

  const stats = [
    { label: "Total Organizations", value: totalRes.count ?? 0, href: "/admin/organizations", icon: Building2, tone: "bg-slate-100 text-slate-800" },
    { label: "Active Workspaces", value: activeRes.count ?? 0, href: "/admin/organizations", icon: Activity, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Suspended", value: suspendedRes.count ?? 0, href: "/admin/organizations", icon: XCircle, tone: "bg-red-50 text-red-700" },
    { label: "Platform Orders", value: ordersRes.count ?? 0, href: "/admin/audit-logs", icon: ClipboardList, tone: "bg-amber-50 text-amber-800" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-admin-bg px-6 py-5 text-white">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            AAL2 Verified Session
          </div>
          <h2 className="mt-2 text-lg font-bold tracking-tight">SnapTech Control Tower</h2>
          <p className="text-xs text-white/60">
            Monitor tenant workspaces, enforce policies, and inspect immutable audit logs.
          </p>
        </div>
        <Link
          href="/admin/organizations"
          className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#111315] hover:bg-amber-300 transition-colors"
        >
          Manage organizations
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href} className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-muted">{stat.label}</p>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-foreground tabular-nums">
                {stat.value}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="surface-panel rounded-2xl p-6">
        <h2 className="text-base font-bold text-foreground">Subscription Plan Tiers</h2>
        <p className="mt-0.5 text-xs text-muted">
          Standard quotas enforced server-side across all tenant workspaces.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2.5 pr-4">Plan</th>
                <th className="py-2.5 pr-4">Monthly</th>
                <th className="py-2.5 pr-4">Outlets</th>
                <th className="py-2.5 pr-4">Staff</th>
                <th className="py-2.5">QR Codes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {DEFAULT_PLAN_DEFINITIONS.map((plan) => (
                <tr key={plan.code} className="hover:bg-background/60 transition-colors">
                  <td className="py-3 pr-4 font-bold text-foreground">{plan.name}</td>
                  <td className="py-3 pr-4 font-medium text-foreground">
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
      subtitle="Master SnapTech Digital control console."
      navItems={SUPER_ADMIN_NAV}
      activeHref="/admin"
      variant="admin"
      showTrialCard={false}
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Checking admin permissions...
          </div>
        }
      >
        <AdminOverviewContent />
      </Suspense>
    </DashboardShell>
  );
}
