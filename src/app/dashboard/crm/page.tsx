import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { CrmGuestsView } from "@/components/dashboard/crm-guests-view";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { buildGuestDirectory } from "@/modules/crm/parse-guests";

async function CrmLiveContent() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to view customers</h2>
        <p className="text-sm text-muted">
          Guest visit history and repeat customers are built automatically from your QR orders.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select("total_minor_units, status, customer_notes, created_at")
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false })
    .limit(500);

  const guests = buildGuestDirectory(
    (data ?? []).map((row) => ({
      totalMinorUnits: Number(row.total_minor_units ?? 0),
      status: row.status,
      customerNotes: row.customer_notes,
      createdAt: row.created_at,
    })),
  );

  return <CrmGuestsView guests={guests} />;
}

export default function CrmPage() {
  return (
    <DashboardShell
      sectionLabel="Business"
      title="Customers"
      subtitle="See repeat guests, phone numbers, visit counts, and total spend."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/crm"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading customers...
          </div>
        }
      >
        <CrmLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
