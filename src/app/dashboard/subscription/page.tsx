import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  SubscriptionPlansView,
  type LatestUpgradeRequest,
} from "@/components/dashboard/subscription-plans-view";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";
import {
  computeOrgSubscriptionLifecycle,
  type OrgSubscriptionLifecycle,
} from "@/modules/subscriptions/lifecycle";
import { getEffectivePlans } from "@/modules/subscriptions/plans";

async function SubscriptionContent() {
  const [ctx, flags, plans] = await Promise.all([
    getAuthenticatedContext(),
    getPlatformFeatureFlags(),
    getEffectivePlans({ onlyActive: true }),
  ]);

  let currentPlanCode = "free";
  let latestRequest: LatestUpgradeRequest | null = null;
  let lifecycle: OrgSubscriptionLifecycle | null = null;

  if (ctx?.organizationId) {
    const supabase = await createSupabaseServerClient();
    const [orgRes, subRes, reqRes] = await Promise.all([
      supabase
        .from("organizations")
        .select("plan_code, created_at")
        .eq("id", ctx.organizationId)
        .maybeSingle(),
      supabase
        .from("subscriptions")
        .select("status, trial_ends_at, current_period_end, updated_at")
        .eq("organization_id", ctx.organizationId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      flags.plan_upgrades
        ? supabase
            .from("plan_upgrade_requests")
            .select("requested_plan_code, status, created_at")
            .eq("organization_id", ctx.organizationId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (orgRes.data?.plan_code) {
      currentPlanCode = orgRes.data.plan_code;
    }
    if (orgRes.data?.created_at) {
      const subRow = subRes.error ? null : subRes.data;
      lifecycle = computeOrgSubscriptionLifecycle(
        orgRes.data.created_at,
        subRow
          ? {
              status: subRow.status,
              trialEndsAt: subRow.trial_ends_at,
              currentPeriodEnd: subRow.current_period_end,
            }
          : null,
      );
    }
    if (reqRes.data) {
      latestRequest = {
        requestedPlanCode: reqRes.data.requested_plan_code,
        status: reqRes.data.status,
        createdAt: reqRes.data.created_at,
      };
    }
  }

  const canRequest = ctx?.roleKey === "owner" || ctx?.roleKey === "admin";

  return (
    <SubscriptionPlansView
      currentPlanCode={currentPlanCode}
      upgradesEnabled={flags.plan_upgrades}
      canRequest={canRequest}
      latestRequest={latestRequest}
      lifecycle={lifecycle}
      plans={plans}
    />
  );
}

export default function SubscriptionPage() {
  return (
    <DashboardShell
      sectionLabel="Settings"
      title="Plan & Free Trial"
      subtitle="Track your venue's exact trial countdown and save on 3M, 6M & 1-Year bundles."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/subscription"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading your plan...
          </div>
        }
      >
        <SubscriptionContent />
      </Suspense>
    </DashboardShell>
  );
}
