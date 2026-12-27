import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  AuditLogsView,
  type AdminAuditLogRow,
} from "@/components/admin/audit-logs-view";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";

async function AuditLogsBody() {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("audit_logs")
    .select("id, action, entity_type, created_at, metadata")
    .order("created_at", { ascending: false })
    .limit(150);

  const logs: AdminAuditLogRow[] = (data ?? []).map((row) => {
    const meta = row.metadata as Record<string, unknown> | null;
    const actorEmail =
      meta && typeof meta.actor_email === "string" ? meta.actor_email : null;
    return {
      id: row.id,
      action: row.action,
      entityType: row.entity_type,
      actorEmail,
      createdAt: row.created_at,
    };
  });

  return <AuditLogsView logs={logs} />;
}

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <AdminShellGate>
        <AuditLogsBody />
      </AdminShellGate>
    </Suspense>
  );
}
