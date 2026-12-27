import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  CreditCard,
  IndianRupee,
  QrCode,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  XCircle,
} from "lucide-react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import { getServerEnv, isCloudinaryConfigured, isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { formatINR } from "@/lib/money";
import {
  PLATFORM_FEATURE_META,
  getPlatformFeatureFlagsWithStatus,
} from "@/modules/features/flags";
import { getEffectivePlans } from "@/modules/subscriptions/plans";

type OverviewOrgRow = {
  id: string;
  name: string;
  business_type: string;
  status: string;
  created_at: string;
  plan_code?: string | null;
  online_payments_enabled?: boolean | null;
};

function countMap(values: string[]): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const val of values) {
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
}

function BreakdownCard({
  title,
  entries,
  barClass,
  emptyLabel,
}: Readonly<{
  title: string;
  entries: Array<[string, number]>;
  barClass: string;
  emptyLabel: string;
}>) {
  const maxVal = entries[0]?.[1] ?? 1;
  return (
    <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-5">
      <h2 className="text-sm font-bold text-foreground">{title}</h2>
      {entries.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">{emptyLabel}</p>
      ) : (
        <div className="space-y-3">
          {entries.map(([key, count]) => {
            const pct = Math.max(10, Math.round((count / maxVal) * 100));
            return (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="capitalize text-foreground">
                    {key.replaceAll("_", " ")}
                  </span>
                  <span className="text-muted tabular-nums">{count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div className={`h-full rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

const QUICK_ACTIONS = [
  {
    href: "/admin/organizations",
    title: "Businesses",
    desc: "Plans, Online Pay & CSV export",
    icon: Building2,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    href: "/admin/users",
    title: "Users",
    desc: "Directory & admin promotion",
    icon: Users,
    tone: "bg-sky-50 text-sky-800",
  },
  {
    href: "/admin/features",
    title: "Feature Controls",
    desc: "Sliding switches & upgrades",
    icon: SlidersHorizontal,
    tone: "bg-primary-soft text-primary",
  },
  {
    href: "/admin/audit-logs",
    title: "Audit Logs",
    desc: "Search, filter & export trail",
    icon: ScrollText,
    tone: "bg-amber-50 text-amber-800",
  },
] as const;

async function AdminOverviewBody() {
  const admin = createSupabaseAdminClient();
        const serverEnv = getServerEnv();
        const [
          totalRes,
          activeRes,
          suspendedRes,
          ordersRes,
          qrRes,
          usersRes,
          orgsFullRes,
          flagSnapshot,
          recentLogsRes,
          upgradesRes,
          payTableRes,
          effectivePlans,
        ] = await Promise.all([
          admin.from("organizations").select("id", { count: "exact", head: true }),
          admin.from("organizations").select("id", { count: "exact", head: true }).eq("status", "active"),
          admin.from("organizations").select("id", { count: "exact", head: true }).eq("status", "suspended"),
          admin.from("orders").select("id", { count: "exact", head: true }),
          admin.from("qr_codes").select("id", { count: "exact", head: true }),
          admin.from("user_profiles").select("id", { count: "exact", head: true }),
          admin
            .from("organizations")
            .select("id, name, business_type, status, created_at, plan_code, online_payments_enabled")
            .order("created_at", { ascending: false })
            .limit(100),
          getPlatformFeatureFlagsWithStatus(),
          admin
            .from("audit_logs")
            .select("id, action, entity_type, created_at")
            .order("created_at", { ascending: false })
            .limit(5),
          admin
            .from("plan_upgrade_requests")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
          admin
            .from("organization_payment_configs")
            .select("organization_id", { count: "exact", head: true }),
          getEffectivePlans(),
        ]);

        let allOrgs: OverviewOrgRow[] = (orgsFullRes.data ?? []) as OverviewOrgRow[];
        if (orgsFullRes.error) {
          const fallback = await admin
            .from("organizations")
            .select("id, name, business_type, status, created_at")
            .order("created_at", { ascending: false })
            .limit(100);
          allOrgs = (fallback.data ?? []) as OverviewOrgRow[];
        }

        const pendingUpgrades =
          flagSnapshot.migrationReady && !upgradesRes.error ? (upgradesRes.count ?? 0) : 0;

        const recentOrgs = allOrgs.slice(0, 5);
        const recentLogs = recentLogsRes.data ?? [];
        const typeBreakdown = countMap(allOrgs.map((o) => o.business_type));
        const planBreakdown = countMap(allOrgs.map((o) => o.plan_code ?? "free"));
        const onlinePayCount = allOrgs.filter((o) => Boolean(o.online_payments_enabled)).length;
        const enabledFlagsCount = Object.values(flagSnapshot.flags).filter(Boolean).length;

        const livePriceMap = new Map(
          effectivePlans.map((p) => [p.code, p.monthlyPriceMinorUnits]),
        );
        const estimatedMrrMinor = allOrgs
          .filter((o) => o.status === "active")
          .reduce((sum, o) => sum + (livePriceMap.get(o.plan_code ?? "free") ?? 0), 0);

        const migration0013Ready = !payTableRes.error;
        const connectedGateways = payTableRes.count ?? 0;

        const readiness = [
          { label: "Supabase Database", ready: isSupabaseConfigured(), note: "Connected" },
          {
            label: "Migration 0012 (Flags & Plans)",
            ready: flagSnapshot.migrationReady,
            note: flagSnapshot.migrationReady ? "Applied" : "Run in SQL Editor",
          },
          {
            label: "Migration 0013 (Client Razorpay)",
            ready: migration0013Ready,
            note: migration0013Ready ? `${connectedGateways} connected` : "Run in SQL Editor",
          },
          {
            label: "Cloudinary Media Uploads",
            ready: isCloudinaryConfigured(),
            note: isCloudinaryConfigured() ? "Ready" : "Env vars pending",
          },
          {
            label: "QR Encryption Key",
            ready: Boolean(serverEnv.QR_TOKEN_SECRET || serverEnv.SUPABASE_SERVICE_ROLE_KEY),
            note: "AES-256-GCM",
          },
        ];

        const stats = [
          { label: "Total Businesses", value: String(totalRes.count ?? 0), href: "/admin/organizations", icon: Building2, tone: "bg-slate-100 text-slate-800" },
          { label: "Active", value: String(activeRes.count ?? 0), href: "/admin/organizations", icon: Activity, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Suspended", value: String(suspendedRes.count ?? 0), href: "/admin/organizations", icon: XCircle, tone: "bg-red-50 text-red-700" },
          { label: "Total Orders", value: String(ordersRes.count ?? 0), href: "/admin/audit-logs", icon: ClipboardList, tone: "bg-amber-50 text-amber-800" },
          { label: "QR Codes", value: String(qrRes.count ?? 0), href: "/admin/organizations", icon: QrCode, tone: "bg-primary-soft text-primary" },
          { label: "Users", value: String(usersRes.count ?? 0), href: "/admin/users", icon: Users, tone: "bg-sky-50 text-sky-800" },
        ];

        return (
          <div className="space-y-5">
            {/* Light Executive Control Tower Hero with Est. MRR */}
            <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border-primary/15 bg-gradient-to-br from-surface via-[#f8fcfa] to-primary-soft/60 px-5 py-5 sm:px-6">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Admin · {enabledFlagsCount}/4 Features ON
                </div>
                <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-foreground">
                  SnapTech Control Tower
                </h2>
                <p className="mt-0.5 text-xs text-muted sm:text-sm">
                  Monitor tenants, users, MRR, feature switches, and audit history in one view.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-primary/15 bg-surface px-4 py-2.5">
                  <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                    <IndianRupee className="h-3 w-3" />
                    Est. Active MRR
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-foreground tabular-nums">
                    {formatINR(estimatedMrrMinor).replace(".00", "")}
                    <span className="ml-0.5 text-[11px] font-medium text-muted">/mo</span>
                  </p>
                </div>
                <Link href="/admin/features" className="btn-primary !h-10 !px-4 !text-xs">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Controls</span>
                </Link>
              </div>
            </div>

            {pendingUpgrades > 0 && (
              <Link
                href="/admin/features"
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                <span>
                  {pendingUpgrades} pending plan upgrade {pendingUpgrades === 1 ? "request" : "requests"} waiting for your approval.
                </span>
                <span className="inline-flex items-center gap-1 font-bold">
                  Review now <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            )}

            {/* Quick Admin Actions */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="surface-card group flex items-start gap-3 rounded-2xl p-4"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${action.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                        {action.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted">{action.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* 6 Core Platform KPIs */}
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

            {/* Live Feature Switches + System Readiness */}
            <div className="grid gap-5 lg:grid-cols-12">
              <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-primary" />
                    <h2 className="text-sm font-bold text-foreground">Live Feature Switches</h2>
                  </div>
                  <Link
                    href="/admin/features"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Manage <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {PLATFORM_FEATURE_META.map((feat) => {
                    const isOn = flagSnapshot.flags[feat.key];
                    return (
                      <Link
                        key={feat.key}
                        href="/admin/features"
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface"
                      >
                        <span className="truncate text-xs font-semibold text-foreground">
                          {feat.label.split(" ")[0]} {feat.label.split(" ")[1]}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isOn ? "bg-success/15 text-success" : "bg-surface-subtle text-muted"
                          }`}
                        >
                          {isOn ? "ON" : "OFF"}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-5 lg:col-span-5">
                <h2 className="text-sm font-bold text-foreground">System Readiness</h2>
                <ul className="space-y-2">
                  {readiness.map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/50 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-foreground">
                        {item.ready ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                        ) : (
                          <CircleAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className={`shrink-0 text-[10px] font-bold ${item.ready ? "text-success" : "text-amber-700"}`}>
                        {item.note}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              {/* Recent Signups */}
              <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-6 lg:col-span-6">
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
                  <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                    {recentOrgs.map((org) => (
                      <li key={org.id}>
                        <Link
                          href={`/admin/organizations/${org.id}`}
                          className="flex items-center justify-between gap-3 bg-surface px-4 py-3 text-sm transition-colors hover:bg-primary-soft/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">{org.name}</p>
                            <p className="truncate text-[11px] capitalize text-muted">
                              {org.business_type.replaceAll("_", " ")} · {(org.plan_code ?? "free").replaceAll("_", " ")} · {org.created_at.slice(0, 10)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[10px] font-bold capitalize text-foreground">
                              {org.status}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-muted" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Recent Audit Activity */}
              <section className="surface-panel space-y-3 rounded-2xl p-4 sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-foreground">Recent Activity</h2>
                  <Link
                    href="/admin/audit-logs"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Full trail
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {recentLogs.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">No activity logged yet.</p>
                ) : (
                  <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                    {recentLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between gap-3 bg-surface px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <code className="truncate font-mono font-semibold text-foreground">
                            {log.action}
                          </code>
                          <p className="mt-0.5 capitalize text-[11px] text-muted">
                            {log.entity_type.replaceAll("_", " ")}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-muted">
                          {log.created_at.slice(0, 16).replace("T", " ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
                <BreakdownCard
                  title="By Business Type"
                  entries={typeBreakdown}
                  barClass="bg-primary"
                  emptyLabel="No breakdown data yet."
                />
                <BreakdownCard
                  title="By Active Plan"
                  entries={planBreakdown}
                  barClass="bg-emerald-500"
                  emptyLabel="No plan data yet."
                />
              </div>
              <div className="surface-panel flex flex-col justify-between gap-4 rounded-2xl p-5 lg:col-span-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-muted">Online Payments Enabled</p>
                    <p className="text-xl font-extrabold text-foreground tabular-nums">
                      {onlinePayCount}{" "}
                      <span className="text-xs font-medium text-muted">/ {allOrgs.length}</span>
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/organizations"
                  className="btn-secondary !h-9 w-full !text-xs"
                >
                  Manage Tenant Payments →
                </Link>
              </div>
            </div>

            <section className="surface-panel rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">Subscription Plan Tiers</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Live plans &amp; quotas controlled from Master Admin.
                  </p>
                </div>
                <Link
                  href="/admin/plans"
                  className="btn-secondary !h-8 !px-3 !text-xs"
                >
                  Edit Plans &amp; Prices →
                </Link>
              </div>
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
                    {effectivePlans.map((plan) => (
                      <tr key={plan.code} className="transition-colors hover:bg-background/60">
                        <td className="py-3 pr-4 font-bold text-foreground">
                          {plan.name}{" "}
                          {!plan.isActive && (
                            <span className="ml-1 rounded-full bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-muted">
                              Hidden
                            </span>
                          )}
                        </td>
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
    <Suspense fallback={<AdminLoadingState />}>
      <AdminShellGate>
        <AdminOverviewBody />
      </AdminShellGate>
    </Suspense>
  );
}
