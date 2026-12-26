import { Suspense } from "react";
import Link from "next/link";
import type { TableState } from "@/config/app";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  TablesManager,
  type LiveTableRow,
} from "@/components/dashboard/tables-manager";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";

async function TablesLiveContent() {
  const ctx = await getAuthenticatedContext();

  if (!ctx?.organizationId) {
    return (
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-foreground">Workspace required</h2>
        <p className="text-sm text-muted">
          Sign in and complete onboarding to add and manage dining tables.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white">
            Sign in
          </Link>
          <Link href="/onboarding" className="rounded-xl border border-border bg-white/80 px-4 py-2 text-xs font-medium text-foreground">
            Onboarding
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("dining_tables")
    .select("id, table_number, label, capacity, state")
    .eq("organization_id", ctx.organizationId)
    .order("table_number", { ascending: true });

  const tables: LiveTableRow[] = (data ?? []).map((row) => ({
    id: row.id,
    tableNumber: row.table_number,
    label: row.label,
    capacity: row.capacity,
    state: row.state as TableState,
  }));

  return <TablesManager tables={tables} />;
}

export default function TablesPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Tables & Floors"
      subtitle="Add dining tables and update live occupancy states."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/tables"
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading tables...</div>}>
        <TablesLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
