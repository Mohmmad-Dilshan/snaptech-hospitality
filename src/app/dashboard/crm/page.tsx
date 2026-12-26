import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  CrmGuestsView,
  type FeedbackEntryRow,
} from "@/components/dashboard/crm-guests-view";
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
          Guest visit history, repeat customers, and star ratings appear here automatically.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const [ordersRes, feedbackRes] = await Promise.all([
    supabase
      .from("orders")
      .select("total_minor_units, status, customer_notes, created_at")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("feedback")
      .select("id, rating, comment, created_at")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const guests = buildGuestDirectory(
    (ordersRes.data ?? []).map((row) => ({
      totalMinorUnits: Number(row.total_minor_units ?? 0),
      status: row.status,
      customerNotes: row.customer_notes,
      createdAt: row.created_at,
    })),
  );

  const feedbackList: FeedbackEntryRow[] = (feedbackRes.data ?? []).map((row) => ({
    id: row.id,
    rating: Number(row.rating),
    comment: row.comment,
    createdAt: row.created_at,
  }));

  return <CrmGuestsView guests={guests} feedbackList={feedbackList} />;
}

export default function CrmPage() {
  return (
    <DashboardShell
      sectionLabel="Business"
      title="Customers & Ratings"
      subtitle="See repeat guests, phone numbers, total spend, and real QR star ratings."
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
