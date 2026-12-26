"use server";

import { randomBytes } from "crypto";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import {
  createOutletSchema,
  onboardingOrgSchema,
} from "@/lib/validation/schemas";
import { generateOrganizationSlug } from "@/modules/organizations/onboarding";

export interface CompleteOnboardingPayload {
  orgName: string;
  businessType: string;
  businessEmail: string;
  contactPhone: string;
  gstin?: string;
  outletName: string;
  outletCode: string;
  outletAddress: string;
  outletCity: string;
  outletState: string;
}

export interface CompleteOnboardingResult {
  ok: boolean;
  message: string;
  organizationId?: string;
  outletId?: string;
}

export async function completeOnboardingAction(
  payload: CompleteOnboardingPayload,
): Promise<CompleteOnboardingResult> {
  const orgParsed = onboardingOrgSchema.safeParse({
    name: payload.orgName,
    businessType: payload.businessType,
    businessEmail: payload.businessEmail,
    contactPhone: payload.contactPhone,
    gstin: payload.gstin ?? "",
  });

  if (!orgParsed.success) {
    return {
      ok: false,
      message: orgParsed.error.issues[0]?.message ?? "Invalid organization details.",
    };
  }

  const outletParsed = createOutletSchema.safeParse({
    name: payload.outletName,
    code: payload.outletCode,
    address: payload.outletAddress,
    city: payload.outletCity,
    state: payload.outletState,
  });

  if (!outletParsed.success) {
    return {
      ok: false,
      message: outletParsed.error.issues[0]?.message ?? "Invalid outlet details.",
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Supabase is not configured. Add credentials to .env.local first.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return {
      ok: false,
      message: "Please sign in first to save your organization workspace.",
    };
  }

  const admin = createSupabaseAdminClient();

  // Ensure user_profiles row exists for foreign-key consistency
  await admin.from("user_profiles").upsert(
    {
      id: user.id,
      email: user.email,
      full_name: (user.user_metadata?.full_name as string | undefined) ?? null,
    },
    { onConflict: "id" },
  );

  const uniqueSlug = `${generateOrganizationSlug(orgParsed.data.name)}-${randomBytes(3).toString("hex")}`;

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({
      name: orgParsed.data.name,
      slug: uniqueSlug,
      business_type: orgParsed.data.businessType,
      status: "active",
      onboarding_step: 4,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (orgError || !org) {
    return { ok: false, message: orgError?.message ?? "Failed to create organization." };
  }

  const { error: memberError } = await admin.from("organization_members").insert({
    organization_id: org.id,
    user_id: user.id,
    role_key: "owner",
    is_active: true,
    invited_by: user.id,
  });

  if (memberError) {
    return { ok: false, message: memberError.message };
  }

  await admin.from("business_profiles").insert({
    organization_id: org.id,
    business_email: orgParsed.data.businessEmail,
    contact_phone: orgParsed.data.contactPhone,
    gstin: orgParsed.data.gstin || null,
  });

  const { data: outlet, error: outletError } = await admin
    .from("outlets")
    .insert({
      organization_id: org.id,
      name: outletParsed.data.name,
      code: outletParsed.data.code,
      address: outletParsed.data.address,
      city: outletParsed.data.city,
      state: outletParsed.data.state,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (outletError || !outlet) {
    return { ok: false, message: outletError?.message ?? "Failed to create first outlet." };
  }

  await admin.from("audit_logs").insert({
    organization_id: org.id,
    outlet_id: outlet.id,
    actor_user_id: user.id,
    action: "organization.onboarded",
    entity_type: "organization",
    entity_id: org.id,
    metadata: { business_type: orgParsed.data.businessType },
  });

  return {
    ok: true,
    message: "Workspace created successfully!",
    organizationId: org.id,
    outletId: outlet.id,
  };
}
