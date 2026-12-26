import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardList,
  QrCode,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { formatINR } from "@/lib/money";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";

function AdminOverviewContent() {
  return (
    <AdminShellGate
      title="Platform Overview"
      subtitle="Master SnapTech Digital control console."
      activeHref="/admin"
    >
      {async () => {
        const admin = createSupabaseAdminClient();
        const [totalRes, activeRes, suspendedRes, ordersRes, qrRes, usersRes, recentOrgsRes] =
          await Promise.all([
            admin.from("organizations").select("id", { count: "exact", head: true }),
            admin.from("organizations").select("id", { count: "exact", head: true }).eq("status", "active"),
            admin.from("organizations").select("id", { count: "exact", head: true }).eq("status", "suspended"),
            admin.from("orders").select("id", { count: "exact", head: true }),
            admin.from("qr_codes").select("id", { count: "exact", head: true }),
            admin.from("user_profiles").select("id", { count: "exact", head: true }),
            admin
              .from("organizations")
              .select("id, name, business_type, status, created_at")
              .order("created_at", { ascending: false })
              .limit(100),
          ]);

        const allOrgs = recentOrgsRes.data ?? [];
        const recentOrgs = allOrgs.slice(0, 5);

        const typeCounts = new Map<string, number>();
        for (const org of allOrgs) {
          typeCounts.set(org.business_type, (typeCounts.get(org.business_type) ?? 0) + 1);
        }
        const typeBreakdown = Array.from(typeCounts.entries()).sort((a, b) => b[1] - a[1]);
        const maxTypeCount = typeBreakdown[0]?.[1] ?? 1;

        const stats = [
          { label: "Total Businesses", value: totalRes.count ?? 0, href: "/admin/organizations", icon: Building2, tone: "bg-slate-100 text-slate-800" },
          { label: "Active", value: activeRes.count ?? 0, href: "/admin/organizations", icon: Activity, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Suspended", value: suspendedRes.count ?? 0, href: "/admin/organizations", icon: XCircle, tone: "bg-red-50 text-red-700" },
          { label: "Total Orders", value: ordersRes.count ?? 0, href: "/admin/audit-logs", icon: ClipboardList, tone: "bg-amber-50 text-amber-800" },
          { label: "QR Codes", value: qrRes.count ?? 0, href: "/admin/organizations", icon: QrCode, tone: "bg-primary-soft text-primary" },
          { label: "Users", value: usersRes.count ?? 0, href: "/admin/audit-logs", icon: Users, tone: "bg-sky-50 text-sky-800" },
        ];

        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-admin-bg px-5 py-5 text-white sm:px-6">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Admin Session
                </div>
                <h2 className="mt-2 text-lg font-bold tracking-tight">SnapTech Control Tower</h2>
                <p className="text-xs text-white/60">
                  Monitor tenant workspaces, enforce policies, and inspect immutable audit logs.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/organizations"
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#111315] transition-colors hover:bg-amber-300"
                >
                  Manage Businesses
                </Link>
                <Link
                  href="/admin/audit-logs"
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10"
                >
                  Audit Logs
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <Link key={stat.label} href={stat.href} className="surface-card rounded-2xl p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-muted">{stat.label}</p>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.tone}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-extrabold text-foreground tabular-nums sm:text-3xl">
                      {stat.value}
                    </p>
                  </Link>
                );
              })}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              {/* Recent Signups */}
              <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-foreground">Recent Signups</h2>
                  <Link
                    href="/admin/organizations"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {recentOrgs.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">No businesses signed up yet.</p>
                ) : (
                  <ul className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                    {recentOrgs.map((org) => (
                      <li
                        key={org.id}
                        className="flex items-center justify-between gap-3 bg-surface px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-foreground">{org.name}</p>
                          <p className="truncate text-[11px] capitalize text-muted">
                            {org.business_type.replaceAll("_", " ")} · {org.created_at.slice(0, 10)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-surface-subtle px-2.5 py-0.5 text-[10px] font-bold capitalize text-foreground">
                          {org.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Business Type Breakdown */}
              <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-6 lg:col-span-5">
                <h2 className="text-base font-bold text-foreground">By Business Type</h2>
                {typeBreakdown.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">No breakdown data yet.</p>
                ) : (
                  <div className="space-y-3">
                    {typeBreakdown.map(([type, count]) => {
                      const pct = Math.max(10, Math.round((count / maxTypeCount) * 100));
                      return (
                        <div key={type} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="capitalize text-foreground">
                              {type.replaceAll("_", " ")}
                            </span>
                            <span className="text-muted tabular-nums">{count}</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              className="h-full rounded-full bg-amber-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <section className="surface-panel rounded-2xl p-5 sm:p-6">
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
                      <tr key={plan.code} className="transition-colors hover:bg-background/60">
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
      }}
    </AdminShellGate>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-admin-bg text-xs text-white/70">
          Verifying admin session...
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
