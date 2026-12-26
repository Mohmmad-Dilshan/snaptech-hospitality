"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";

export interface StaffActionResult {
  ok: boolean;
  message: string;
}

const ASSIGNABLE_ROLES = new Set([
  "admin",
  "manager",
  "cashier",
  "waiter",
  "kitchen",
  "receptionist",
  "housekeeping",
]);

function readField(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

async function authorizeStaffManager() {
  const flags = await getPlatformFeatureFlags();
  if (!flags.staff_invites) {
    return { ok: false as const, message: "Staff invites are currently turned off by Snaptech Admin." };
  }
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false as const, message: "Workspace not found." };
  }
  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return { ok: false as const, message: "Only an Owner or Admin can manage team members." };
  }
  return { ok: true as const, ctx };
}

export async function inviteStaffAction(formData: FormData): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  const displayName = readField(formData, "displayName");
  const email = readField(formData, "email").toLowerCase();
  const phone = readField(formData, "phone");
  const roleKey = readField(formData, "roleKey") || "waiter";

  if (displayName.length < 2 || !email.includes("@")) {
    return { ok: false, message: "Enter a valid name and email address." };
  }
  if (!ASSIGNABLE_ROLES.has(roleKey)) {
    return { ok: false, message: "Choose a valid staff role." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existingProfile } = await createSupabaseAdminClient()
    .from("user_profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  let status = "invited";
  if (existingProfile?.id) {
    const admin = createSupabaseAdminClient();
    const { error: memberError } = await admin.from("organization_members").upsert(
      {
        organization_id: auth.ctx.organizationId,
        user_id: existingProfile.id,
        role_key: roleKey,
        is_active: true,
        invited_by: auth.ctx.userId,
      },
      { onConflict: "organization_id,user_id" },
    );
    if (!memberError) {
      status = "active";
    }
  }

  const { error: staffError } = await supabase.from("staff_profiles").insert({
    organization_id: auth.ctx.organizationId,
    outlet_id: auth.ctx.outletId,
    user_id: existingProfile?.id ?? null,
    display_name: displayName,
    email,
    phone: phone || null,
    role_key: roleKey,
    status,
    is_active: status === "active",
  });

  if (staffError) {
    return {
      ok: false,
      message: "Run migration 0012 in Supabase to enable staff invites.",
    };
  }

  await supabase.from("audit_logs").insert({
    organization_id: auth.ctx.organizationId,
    outlet_id: auth.ctx.outletId,
    actor_user_id: auth.ctx.userId,
    action: "staff.invited",
    entity_type: "staff_profile",
    metadata: { email, role_key: roleKey, status },
  });

  revalidatePath("/dashboard/staff");
  return {
    ok: true,
    message:
      status === "active"
        ? `${displayName} already has an account and was added to your team immediately.`
        : `Invite saved for ${displayName}. They will appear active once they sign up with ${email}.`,
  };
}

export async function updateMemberRoleAction(
  memberId: string,
  nextRole: string,
): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  if (!ASSIGNABLE_ROLES.has(nextRole)) {
    return { ok: false, message: "Cannot assign that role." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: target } = await supabase
    .from("organization_members")
    .select("id, user_id, role_key")
    .eq("id", memberId)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!target) {
    return { ok: false, message: "Team member not found." };
  }
  if (target.user_id === auth.ctx.userId || target.role_key === "owner") {
    return { ok: false, message: "Owner role and your own role cannot be changed here." };
  }

  const { error } = await supabase
    .from("organization_members")
    .update({ role_key: nextRole })
    .eq("id", memberId)
    .eq("organization_id", auth.ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/staff");
  return { ok: true, message: `Updated role to ${nextRole}.` };
}

export async function setMemberActiveAction(
  memberId: string,
  isActive: boolean,
): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  const supabase = await createSupabaseServerClient();
  const { data: target } = await supabase
    .from("organization_members")
    .select("id, user_id, role_key")
    .eq("id", memberId)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!target) {
    return { ok: false, message: "Team member not found." };
  }
  if (target.user_id === auth.ctx.userId || target.role_key === "owner") {
    return { ok: false, message: "You cannot pause the owner account or yourself." };
  }

  const { error } = await supabase
    .from("organization_members")
    .update({ is_active: isActive })
    .eq("id", memberId)
    .eq("organization_id", auth.ctx.organizationId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/staff");
  return { ok: true, message: isActive ? "Team member reactivated." : "Team member paused." };
}
