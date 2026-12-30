"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import type { MainMenuOrderMode } from "@/modules/crm/loyalty";

const loyaltyBioSchema = z.object({
  mainMenuOrderMode: z.enum(["view_only", "takeaway"]),
  loyaltyEnabled: z.boolean(),
  loyaltyTargetOrders: z.coerce.number().int().min(2).max(500),
  loyaltyRewardLabel: z.string().trim().min(2).max(60),
});

export interface LoyaltyActionResult {
  ok: boolean;
  message: string;
}

export async function saveLoyaltyAndBioSettingsAction(input: {
  mainMenuOrderMode: MainMenuOrderMode;
  loyaltyEnabled: boolean;
  loyaltyTargetOrders: number;
  loyaltyRewardLabel: string;
}): Promise<LoyaltyActionResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false, message: "Workspace not found." };
  }
  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return { ok: false, message: "Only an Owner or Admin can update these settings." };
  }

  const parsed = loyaltyBioSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid settings.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("business_profiles")
    .upsert(
      {
        organization_id: ctx.organizationId,
        main_menu_order_mode: parsed.data.mainMenuOrderMode,
        loyalty_enabled: parsed.data.loyaltyEnabled,
        loyalty_target_orders: parsed.data.loyaltyTargetOrders,
        loyalty_reward_label: parsed.data.loyaltyRewardLabel,
      },
      { onConflict: "organization_id" },
    );

  if (error) {
    return {
      ok: false,
      message:
        "Run migration 0016_bio_mode_and_loyalty.sql in Supabase SQL Editor first to save these settings.",
    };
  }

  revalidatePath("/dashboard/crm");
  revalidatePath("/dashboard/settings");
  revalidatePath("/customer");
  return {
    ok: true,
    message: "Saved! Instagram bio menu mode & loyalty rewards are now live.",
  };
}
