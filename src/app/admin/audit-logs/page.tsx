import { Suspense } from "react";
import Link from "next/link";
import { ScrollText, ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";

async function AuditLogsContent() {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) {
    return (
      <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="text-lg font-bold text-foreground">Platform Admin Access Required</h2>
        <div className="flex justify-center gap-2.5">
          <Link href="/login" className="btn-dark !py-2 !text-xs">Sign in</Link>
          <Link href="/admin/security" className="btn-primary !py-2 !text-xs">Verify 2FA</Link>
        </div>
      </div>
    );
  }

  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("audit_logs")
    .select("id, action, entity_type, created_at, metadata")
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data || data.length === 0) {
    return (
      <div className="surface-panel rounded-2xl p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
          <ScrollText className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-base font-bold text-foreground">No audit events recorded yet</h2>
        <p className="mt-1 text-xs text-muted">
          Administrative and onboarding actions will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="surface-panel rounded-2xl p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-foreground">
          Recent Audit Logs ({data.length})
        </h2>
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          Immutable Trail
        </span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="py-2.5 pr-4">Action</th>
              <th className="py-2.5 pr-4">Entity</th>
              <th className="py-2.5">Timestamp (UTC)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((log) => (
              <tr key={log.id} className="hover:bg-background/60 transition-colors">
                <td className="py-3 pr-4">
                  <code className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                    {log.action}
                  </code>
                </td>
                <td className="py-3 pr-4 capitalize text-muted">{log.entity_type}</td>
                <td className="py-3 font-mono text-xs text-muted">
                  {log.created_at.slice(0, 19).replace("T", " ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <DashboardShell
      sectionLabel="Super Admin"
      title="Audit Logs"
      subtitle="Immutable trail of onboarding and administrative actions."
      navItems={SUPER_ADMIN_NAV}
      activeHref="/admin/audit-logs"
      variant="admin"
      showTrialCard={false}
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading audit logs...
          </div>
        }
      >
        <AuditLogsContent />
      </Suspense>
    </DashboardShell>
  );
}
