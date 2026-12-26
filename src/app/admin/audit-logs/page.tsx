import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getVerifiedPlatformAdmin } from "@/modules/admin/actions";

async function AuditLogsContent() {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-3xl p-8 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-warning" />
        <h2 className="text-lg font-semibold text-foreground">Platform Admin Access Required</h2>
        <Link href="/login" className="inline-flex rounded-full bg-primary px-5 py-2 text-xs font-semibold text-white">
          Sign in
        </Link>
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
      <div className="glass-panel rounded-3xl p-8 text-center text-sm text-muted">
        No audit events recorded yet.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-3xl p-6">
      <h2 className="text-base font-semibold text-foreground">
        Recent Audit Logs ({data.length})
      </h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border/70 text-xs uppercase text-muted">
            <tr>
              <th className="py-2.5 pr-4">Action</th>
              <th className="py-2.5 pr-4">Entity</th>
              <th className="py-2.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {data.map((log) => (
              <tr key={log.id}>
                <td className="py-3 pr-4 font-medium text-foreground">{log.action}</td>
                <td className="py-3 pr-4 capitalize text-muted">{log.entity_type}</td>
                <td className="py-3 text-xs text-muted">{log.created_at.slice(0, 19).replace("T", " ")}</td>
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
      showTrialCard={false}
    >
      <Suspense fallback={<div className="glass-panel rounded-2xl p-6 text-sm text-muted">Loading audit logs...</div>}>
        <AuditLogsContent />
      </Suspense>
    </DashboardShell>
  );
}
