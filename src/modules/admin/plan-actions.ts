"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import {
  getVerifiedPlatformAdmin,
  type AdminActionResult,
} from "@/modules/admin/actions";
import { isValidPlanCode } from "@/modules/features/constants";
import { DEFAULT_PLAN_DEFINITIONS } from "@/modules/subscriptions/entitlements";
import { ALL_PLAN_MODULES } from "@/modules/subscriptions/plans";

const ALLOWED_MODULE_SET = new Set(ALL_PLAN_MODULES.map((m) => m.key));

const updatePlanSchema = z.object({
  code: z.string().trim(),
  name: z.string().trim().min(2, "Plan name must be at least 2 characters.").max(50),
  trialDays: z.coerce.number().int().min(0).max(365).default(30),
  monthlyPriceRupees: z.coerce.number().min(0, "Price must be 0 or higher.").max(500000),
  price3mRupees: z.coerce.number().min(0).max(2000000).default(0),
  price6mRupees: z.coerce.number().min(0).max(4000000).default(0),
  price12mRupees: z.coerce.number().min(0).max(8000000).default(0),
  maxOutlets: z.coerce.number().int().min(1).max(1000),
  maxStaff: z.coerce.number().int().min(1).max(5000),
  maxQrCodes: z.coerce.number().int().min(1).max(50000),
  isActive: z.boolean(),
  modules: z.array(z.string()),
});

function forbiddenResult(): AdminActionResult {
  return {
    ok: false,
    message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
  };
}

function revalidatePlanPaths(): void {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/plans");
  revalidatePath("/admin/organizations");
  revalidatePath("/admin/features");
  revalidatePath("/admin/audit-logs");
  revalidatePath("/dashboard/subscription");
}

export async function updateSubscriptionPlanAction(input: {
  code: string;
  name: string;
  trialDays?: number;
  monthlyPriceRupees: number;
  price3mRupees?: number;
  price6mRupees?: number;
  price12mRupees?: number;
  maxOutlets: number;
  maxStaff: number;
  maxQrCodes: number;
  isActive: boolean;
  modules: readonly string[];
}): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  const parsed = updatePlanSchema.safeParse({
    ...input,
    modules: [...input.modules],
  });
  if (!parsed.success || !isValidPlanCode(parsed.data.code)) {
    return {
      ok: false,
      message: parsed.error?.issues[0]?.message ?? "Invalid plan settings.",
    };
  }

  const cleanModules = parsed.data.modules.filter((m) => ALLOWED_MODULE_SET.has(m));
  if (cleanModules.length === 0) {
    return { ok: false, message: "Enable at least one module for this plan." };
  }

  const basePayload = {
    code: parsed.data.code,
    name: parsed.data.name,
    billing_interval: "monthly",
    price_minor_units: Math.round(parsed.data.monthlyPriceRupees * 100),
    currency: "INR",
    max_outlets: parsed.data.maxOutlets,
    max_staff: parsed.data.maxStaff,
    max_qr_codes: parsed.data.maxQrCodes,
    is_active: parsed.data.isActive,
    modules: cleanModules,
    updated_at: new Date().toISOString(),
  };

  const extendedPayload = {
    ...basePayload,
    trial_days: parsed.data.trialDays,
    price_3m_minor_units: Math.round(parsed.data.price3mRupees * 100),
    price_6m_minor_units: Math.round(parsed.data.price6mRupees * 100),
    price_12m_minor_units: Math.round(parsed.data.price12mRupees * 100),
  };

  const admin = createSupabaseAdminClient();
  let { error } = await admin
    .from("subscription_plans")
    .upsert(extendedPayload, { onConflict: "code" });

  let savedCycles = !error;
  if (error?.message?.toLowerCase().includes("price_3m_minor_units") || error?.message?.toLowerCase().includes("trial_days")) {
    const retry = await admin
      .from("subscription_plans")
      .upsert(basePayload, { onConflict: "code" });
    error = retry.error;
    savedCycles = false;
  }

  if (error) {
    return {
      ok: false,
      message: "Run migration 0014 & 0015 in Supabase SQL Editor first to enable editable plans & bundle cycles.",
    };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "subscription_plan.updated",
    entity_type: "subscription_plan",
    metadata: {
      code: parsed.data.code,
      trial_days: parsed.data.trialDays,
      price_inr: parsed.data.monthlyPriceRupees,
      price_3m_inr: parsed.data.price3mRupees,
      price_6m_inr: parsed.data.price6mRupees,
      price_12m_inr: parsed.data.price12mRupees,
      max_outlets: parsed.data.maxOutlets,
      max_staff: parsed.data.maxStaff,
      max_qr_codes: parsed.data.maxQrCodes,
      is_active: parsed.data.isActive,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  revalidatePlanPaths();
  const suffix = savedCycles
    ? ` (1M ₹${parsed.data.monthlyPriceRupees} · 3M ₹${parsed.data.price3mRupees} · 6M ₹${parsed.data.price6mRupees} · 1Y ₹${parsed.data.price12mRupees})`
    : " — run migration 0015 to save 3M/6M/1Y bundle prices.";
  return {
    ok: true,
    message: `Saved ${parsed.data.name}${suffix}`,
  };
}

export async function resetSubscriptionPlanAction(code: string): Promise<AdminActionResult> {
  if (!isValidPlanCode(code)) {
    return { ok: false, message: "Invalid plan code." };
  }
  const defaults = DEFAULT_PLAN_DEFINITIONS.find((p) => p.code === code);
  if (!defaults) {
    return { ok: false, message: "Default definition not found." };
  }
  return updateSubscriptionPlanAction({
    code: defaults.code,
    name: defaults.name,
    trialDays: defaults.trialDays,
    monthlyPriceRupees: defaults.monthlyPriceMinorUnits / 100,
    price3mRupees: defaults.price3mMinorUnits / 100,
    price6mRupees: defaults.price6mMinorUnits / 100,
    price12mRupees: defaults.price12mMinorUnits / 100,
    maxOutlets: defaults.maxOutlets,
    maxStaff: defaults.maxStaff,
    maxQrCodes: defaults.maxQrCodes,
    isActive: true,
    modules: defaults.modules,
  });
}
