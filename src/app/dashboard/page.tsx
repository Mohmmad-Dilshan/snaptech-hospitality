import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ClipboardList,
  Grid2x2,
  LogOut,
  Plus,
  QrCode,
  UtensilsCrossed,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { logoutAction } from "@/modules/auth/actions";

async function DashboardLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx) {
    return (
      <div className="surface-panel mx-auto max-w-xl rounded-2xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <UtensilsCrossed className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Sign in to open your workspace
        </h2>
        <p className="text-sm text-muted">
          Manage your digital menu, dining tables, saved QR codes, live orders, and kitchen tickets
          in one isolated workspace.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/login" className="btn-primary">
            Sign in
          </Link>
          <Link href="/register" className="btn-secondary">
            Start 30-day free trial
          </Link>
        </div>
      </div>
    );
  }

  let menuCount = 0;
  let tableCount = 0;
  let qrCount = 0;
  let orderCount = 0;

  if (ctx.organizationId) {
    const supabase = await createSupabaseServerClient();
    const [m, t, q, o] = await Promise.all([
      supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", ctx.organizationId),
      supabase
        .from("dining_tables")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", ctx.organizationId),
      supabase
        .from("qr_codes")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", ctx.organizationId),
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", ctx.organizationId),
    ]);
    menuCount = m.count ?? 0;
    tableCount = t.count ?? 0;
    qrCount = q.count ?? 0;
    orderCount = o.count ?? 0;
  }

  const steps = [
    { done: true, label: "Account signed in", desc: ctx.email, href: "/dashboard" },
    {
      done: Boolean(ctx.organizationId),
      label: "Create workspace & first outlet",
      desc: ctx.outletName ? `Active: ${ctx.outletName}` : "Set up business name, GSTIN & outlet",
      href: "/onboarding",
    },
    {
      done: tableCount > 0,
      label: "Add dining tables",
      desc: `${tableCount} ${tableCount === 1 ? "table" : "tables"} configured`,
      href: "/dashboard/tables",
    },
    {
      done: menuCount > 0,
      label: "Add menu items",
      desc: `${menuCount} ${menuCount === 1 ? "item" : "items"} published`,
      href: "/dashboard/menu",
    },
    {
      done: qrCount > 0,
      label: "Generate table QR codes",
      desc: `${qrCount} ${qrCount === 1 ? "QR code" : "QR codes"} saved`,
      href: "/dashboard/qr",
    },
  ];
  const completedCount = steps.filter((s) => s.done).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  const stats = [
    { label: "Menu Items", value: menuCount, href: "/dashboard/menu", icon: UtensilsCrossed, tone: "bg-primary-soft text-primary" },
    { label: "Dining Tables", value: tableCount, href: "/dashboard/tables", icon: Grid2x2, tone: "bg-amber-50 text-amber-800" },
    { label: "Saved QR Codes", value: qrCount, href: "/dashboard/qr", icon: QrCode, tone: "bg-slate-100 text-slate-700" },
    { label: "Total Orders", value: orderCount, href: "/dashboard/orders", icon: ClipboardList, tone: "bg-emerald-50 text-emerald-700" },
  ];

  const quickActions = [
    { label: "Add menu item", href: "/dashboard/menu", icon: Plus },
    { label: "Create QR code", href: "/dashboard/qr", icon: QrCode },
    { label: "Manage tables", href: "/dashboard/tables", icon: Grid2x2 },
    { label: "Open kitchen", href: "/dashboard/kitchen", icon: ArrowRight },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace banner */}
      <section className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold capitalize text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {ctx.roleKey ? ctx.roleKey.replace("_", " ") : "Active Session"}
            </span>
            {ctx.outletName && (
              <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted">
                Outlet: {ctx.outletName}
              </span>
            )}
          </div>
          <h2 className="mt-2 truncate text-xl font-bold tracking-tight text-foreground">
            {ctx.organizationName ?? "Finish setting up your workspace"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">{ctx.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!ctx.organizationId && (
            <Link href="/onboarding" className="btn-primary !py-2 !text-xs">
              Complete setup
            </Link>
          )}
          <form action={logoutAction}>
            <button type="submit" className="btn-secondary !py-2 !text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </section>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="surface-card group flex flex-col justify-between rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowRight className="h-4 w-4 text-muted/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <div className="mt-4">
                <p className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs font-medium text-muted">{stat.label}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick actions + Checklist */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="surface-panel rounded-2xl p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-foreground">Launch Checklist</h3>
              <p className="text-xs text-muted">
                {completedCount} of {steps.length} steps complete ({progressPercent}%)
              </p>
            </div>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ul className="mt-5 divide-y divide-border rounded-xl border border-border overflow-hidden">
            {steps.map((step) => (
              <li key={step.label}>
                <Link
                  href={step.href}
                  className="flex items-center justify-between gap-3 bg-surface px-4 py-3.5 text-sm hover:bg-background/70 transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-border-strong" />
                    )}
                    <div className="min-w-0">
                      <div className={`truncate text-sm font-semibold ${step.done ? "text-muted" : "text-foreground"}`}>
                        {step.label}
                      </div>
                      <div className="truncate text-xs text-muted">{step.desc}</div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      step.done
                        ? "bg-success/10 text-success"
                        : "bg-primary-soft text-primary"
                    }`}
                  >
                    {step.done ? "Done" : "Open"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface-panel rounded-2xl p-6 lg:col-span-4 space-y-4">
          <div>
            <h3 className="text-base font-bold text-foreground">Quick Actions</h3>
            <p className="text-xs text-muted">Jump right into daily tasks.</p>
          </div>
          <div className="space-y-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 text-sm font-semibold text-foreground hover:border-border-strong hover:bg-surface-subtle transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-primary" />
                    {action.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Overview"
      subtitle="Live venue snapshot, quick actions, and launch progress."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading workspace...
          </div>
        }
      >
        <DashboardLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
