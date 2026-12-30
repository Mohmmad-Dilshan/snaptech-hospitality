import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import { PlansManagerView } from "@/components/admin/plans-manager-view";
import { getPlatformFeatureFlags } from "@/modules/features/flags";
import { getEffectivePlansWithStatus } from "@/modules/subscriptions/plans";

async function AdminPlansBody() {
  const [{ plans, migrationReady, cyclesReady }, flags] = await Promise.all([
    getEffectivePlansWithStatus(),
    getPlatformFeatureFlags(),
  ]);

  return (
    <PlansManagerView
      initialPlans={plans}
      migrationReady={migrationReady}
      cyclesReady={cyclesReady}
      initialEnforceLimits={flags.enforce_plan_limits}
    />
  );
}

export default function AdminPlansPage() {
  return (
    <Suspense fallback={<AdminLoadingState />}>
      <AdminShellGate>
        <AdminPlansBody />
      </AdminShellGate>
    </Suspense>
  );
}
