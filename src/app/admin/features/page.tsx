import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  FeatureFlagsPanel,
  type UpgradeRequestRow,
} from "@/components/admin/feature-flags-panel";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { getPlatformFeatureFlagsWithStatus } from "@/modules/features/flags";

function FeaturesContent() {
  return (
    <AdminShellGate
      title="Feature Controls"
      subtitle="Master ON/OFF switches for optional SaaS modules and plan upgrade approvals."
      activeHref="/admin/features"
    >
      {async () => {
        const admin = createSupabaseAdminClient();
        const [{ flags, migrationReady }, upgradesRes] = await Promise.all([
          getPlatformFeatureFlagsWithStatus(),
          admin
            .from("plan_upgrade_requests")
            .select(
              "id, organization_id, requested_plan_code, status, note, created_at, organizations(name, plan_code)",
            )
            .order("created_at", { ascending: false })
            .limit(50),
        ]);

        const upgradeRequests: UpgradeRequestRow[] =
          migrationReady && !upgradesRes.error
            ? (upgradesRes.data ?? []).map((row) => {
                const orgRel = row.organizations as
                  | { name?: string; plan_code?: string }
                  | { name?: string; plan_code?: string }[]
                  | null
                  | undefined;
                const org = Array.isArray(orgRel) ? orgRel[0] : orgRel;
                return {
                  id: row.id,
                  organizationId: row.organization_id,
                  organizationName: org?.name ?? "Unknown business",
                  currentPlanCode: org?.plan_code ?? "free",
                  requestedPlanCode: row.requested_plan_code,
                  status: row.status,
                  note: row.note ?? null,
                  createdAt: row.created_at,
                };
              })
            : [];

        return (
          <FeatureFlagsPanel
            initialFlags={flags}
            migrationReady={migrationReady}
            upgradeRequests={upgradeRequests}
          />
        );
      }}
    </AdminShellGate>
  );
}

export default function AdminFeaturesPage() {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <FeaturesContent />
    </Suspense>
  );
}
