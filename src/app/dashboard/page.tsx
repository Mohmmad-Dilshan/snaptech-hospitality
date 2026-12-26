import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { logoutAction } from "@/modules/auth/actions";

async function DashboardLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx) {
    return (
      <div className="glass-panel rounded-2xl p-8 space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Sign in to manage your business</h2>
        <p className="max-w-xl text-sm text-muted">
          Create your account or sign in to access your isolated organization dashboard, live menu
          builder, dining tables, and saved QR codes.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-xl border border-border bg-white/80 px-5 py-2.5 text-sm font-medium text-foreground hover:bg-white"
          >
            Create account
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
    { done: true, label: "Account signed in", href: "/dashboard" },
    { done: Boolean(ctx.organizationId), label: "Create workspace & outlet", href: "/onboarding" },
    { done: tableCount > 0, label: "Add dining tables", href: "/dashboard/tables" },
    { done: menuCount > 0, label: "Add menu items", href: "/dashboard/menu" },
    { done: qrCount > 0, label: "Generate table QR codes", href: "/dashboard/qr" },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            {ctx.roleKey ? `Signed in · ${ctx.roleKey}` : "Signed in"}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-foreground">
            {ctx.organizationName ?? "No workspace created yet"}
          </h2>
          <p className="text-xs text-muted">
            {ctx.email}
            {ctx.outletName ? ` · Active outlet: ${ctx.outletName}` : ""}
          </p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-xl border border-border bg-white/80 px-4 py-2 text-xs font-semibold text-foreground hover:bg-white"
          >
            Sign out
          </button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Menu Items", value: menuCount, href: "/dashboard/menu" },
          { label: "Tables", value: tableCount, href: "/dashboard/tables" },
          { label: "Saved QR Codes", value: qrCount, href: "/dashboard/qr" },
          { label: "Orders", value: orderCount, href: "/dashboard/orders" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href} className="glass-card rounded-2xl p-5">
            <p className="text-xs font-medium text-muted">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold text-foreground">{stat.value}</p>
          </Link>
        ))}
      </div>

      <section className="glass-panel rounded-2xl p-6">
        <h3 className="text-base font-semibold text-foreground">Setup Checklist</h3>
        <ul className="mt-4 space-y-2.5">
          {steps.map((step) => (
            <li key={step.label}>
              <Link
                href={step.href}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-white/60 px-4 py-3 text-sm hover:bg-white/90 transition-colors"
              >
                <span className="flex items-center gap-2.5 font-medium text-foreground">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted" />
                  )}
                  {step.label}
                </span>
                <span className="text-xs font-semibold text-primary">
                  {step.done ? "Done" : "Setup →"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Business Dashboard"
      subtitle="Live organization overview and guided setup."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard"
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading workspace...</div>}>
        <DashboardLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
