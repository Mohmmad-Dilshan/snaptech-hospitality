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
  monthlyPriceRupees: z.coerce.number().min(0, "Price must be 0 or higher.").max(500000),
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
  monthlyPriceRupees: number;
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

  const priceMinor = Math.round(parsed.data.monthlyPriceRupees * 100);
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("subscription_plans").upsert(
    {
      code: parsed.data.code,
      name: parsed.data.name,
      billing_interval: "monthly",
      price_minor_units: priceMinor,
      currency: "INR",
      max_outlets: parsed.data.maxOutlets,
      max_staff: parsed.data.maxStaff,
      max_qr_codes: parsed.data.maxQrCodes,
      is_active: parsed.data.isActive,
      modules: cleanModules,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "code" },
  );

  if (error) {
    return {
      ok: false,
      message: "Run migration 0014 in Supabase SQL Editor first to enable editable plans & modules.",
    };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "subscription_plan.updated",
    entity_type: "subscription_plan",
    metadata: {
      code: parsed.data.code,
      price_inr: parsed.data.monthlyPriceRupees,
      max_outlets: parsed.data.maxOutlets,
      max_staff: parsed.data.maxStaff,
      max_qr_codes: parsed.data.maxQrCodes,
      is_active: parsed.data.isActive,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  revalidatePlanPaths();
  return {
    ok: true,
    message: `Saved ${parsed.data.name} (₹${parsed.data.monthlyPriceRupees}/mo) — live on Landing Page & Subscriptions.`,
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
    monthlyPriceRupees: defaults.monthlyPriceMinorUnits / 100,
    maxOutlets: defaults.maxOutlets,
    maxStaff: defaults.maxStaff,
    maxQrCodes: defaults.maxQrCodes,
    isActive: true,
    modules: defaults.modules,
  });
}
