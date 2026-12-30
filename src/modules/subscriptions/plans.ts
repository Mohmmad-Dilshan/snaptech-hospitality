import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { checkQuota } from "@/modules/subscriptions/entitlements";
import { getPlatformFeatureFlags } from "@/modules/features/flags";
import { VALID_PLAN_CODES } from "@/modules/features/constants";
import {
  getDefaultManagedPlans,
  mergePlanRowsWithDefaults,
  type ManagedPlanDefinition,
  type RawPlanRow,
} from "@/modules/subscriptions/plan-utils";

export {
  ALL_PLAN_MODULES,
  getDefaultManagedPlans,
  mergePlanRowsWithDefaults,
  type ManagedPlanDefinition,
} from "@/modules/subscriptions/plan-utils";

export async function getEffectivePlansWithStatus(): Promise<{
  plans: ManagedPlanDefinition[];
  migrationReady: boolean;
  cyclesReady: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { plans: getDefaultManagedPlans(), migrationReady: false, cyclesReady: false };
  }

  try {
    const admin = createSupabaseAdminClient();
    const full = await admin
      .from("subscription_plans")
      .select(
        "code, name, price_minor_units, trial_days, price_3m_minor_units, price_6m_minor_units, price_12m_minor_units, max_outlets, max_staff, max_qr_codes, is_active, modules",
      )
      .in("code", [...VALID_PLAN_CODES]);

    if (!full.error) {
      return {
        plans: mergePlanRowsWithDefaults(full.data as RawPlanRow[]),
        migrationReady: true,
        cyclesReady: true,
      };
    }

    // Fallback when migration 0015 hasn't run yet (0014 exists)
    const res = await admin
      .from("subscription_plans")
      .select(
        "code, name, price_minor_units, max_outlets, max_staff, max_qr_codes, is_active, modules",
      )
      .in("code", [...VALID_PLAN_CODES]);

    if (res.error) {
      const basic = await admin
        .from("subscription_plans")
        .select("code, name, price_minor_units, max_outlets, max_staff, max_qr_codes, is_active")
        .in("code", [...VALID_PLAN_CODES]);
      if (basic.error) {
        return { plans: getDefaultManagedPlans(), migrationReady: false, cyclesReady: false };
      }
      return {
        plans: mergePlanRowsWithDefaults(basic.data as RawPlanRow[]),
        migrationReady: false,
        cyclesReady: false,
      };
    }

    return {
      plans: mergePlanRowsWithDefaults(res.data as RawPlanRow[]),
      migrationReady: true,
      cyclesReady: false,
    };
  } catch {
    return { plans: getDefaultManagedPlans(), migrationReady: false, cyclesReady: false };
  }
}

export async function getEffectivePlans(opts?: {
  onlyActive?: boolean;
}): Promise<ManagedPlanDefinition[]> {
  const { plans } = await getEffectivePlansWithStatus();
  return opts?.onlyActive ? plans.filter((p) => p.isActive) : plans;
}

/**
 * Checks whether an organization can add another QR code or staff account.
 * Respects Master Admin `enforce_plan_limits` flag (defaults to OFF for free trials).
 */
export async function checkOrgQuotaLimit(
  organizationId: string,
  resource: "qr_codes" | "staff",
): Promise<{ allowed: boolean; message?: string }> {
  const flags = await getPlatformFeatureFlags();
  if (!flags.enforce_plan_limits) {
    return { allowed: true };
  }

  const admin = createSupabaseAdminClient();
  const [orgRes, plans, countRes] = await Promise.all([
    admin
      .from("organizations")
      .select("plan_code")
      .eq("id", organizationId)
      .maybeSingle(),
    getEffectivePlans(),
    resource === "qr_codes"
      ? admin
          .from("qr_codes")
          .select("id", { head: true, count: "exact" })
          .eq("organization_id", organizationId)
          .eq("status", "active")
      : admin
          .from("staff_profiles")
          .select("id", { head: true, count: "exact" })
          .eq("organization_id", organizationId)
          .neq("status", "inactive"),
  ]);

  const planCode = orgRes.data?.plan_code ?? "free";
  const plan = plans.find((p) => p.code === planCode) ?? plans[0];
  const currentCount = countRes.count ?? 0;
  const maxAllowed = resource === "qr_codes" ? plan.maxQrCodes : plan.maxStaff;
  const quota = checkQuota(currentCount, maxAllowed);

  if (quota.allowed) {
    return { allowed: true };
  }

  const label = resource === "qr_codes" ? "active QR codes" : "staff accounts";
  return {
    allowed: false,
    message: `Plan limit reached: your ${plan.name} plan allows up to ${maxAllowed} ${label} (${currentCount}/${maxAllowed}). Upgrade your plan to add more.`,
  };
}
