import { Suspense } from "react";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import {
  FeatureFlagsPanel,
  type UpgradeRequestRow,
} from "@/components/admin/feature-flags-panel";
import { getServerEnv } from "@/config/env";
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
        const [{ flags, migrationReady }, serverEnv] = await Promise.all([
          getPlatformFeatureFlagsWithStatus(),
          Promise.resolve(getServerEnv()),
        ]);

        const razorpayConfigured = Boolean(
          serverEnv.RAZORPAY_KEY_ID &&
            serverEnv.RAZORPAY_KEY_SECRET &&
            serverEnv.RAZORPAY_WEBHOOK_SECRET,
        );

        let upgradeRequests: UpgradeRequestRow[] = [];
        if (migrationReady) {
          const admin = createSupabaseAdminClient();
          const { data } = await admin
            .from("plan_upgrade_requests")
            .select(
              "id, organization_id, requested_plan_code, status, note, created_at, organizations(name, plan_code)",
            )
            .order("created_at", { ascending: false })
            .limit(50);

          upgradeRequests = (data ?? []).map((row) => {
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
          });
        }

        return (
          <FeatureFlagsPanel
            initialFlags={flags}
            migrationReady={migrationReady}
            razorpayConfigured={razorpayConfigured}
            upgradeRequests={upgradeRequests}
          />
        );
      }}
    </AdminShellGate>
  );
}

export default function AdminFeaturesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-admin-bg text-xs text-white/70">
          Verifying admin session...
        </div>
      }
    >
      <FeaturesContent />
    </Suspense>
  );
}
