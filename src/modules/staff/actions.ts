"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { resolveLiveOriginFromHeaders } from "@/lib/url/request-origin";
import { getAuthenticatedContext } from "@/modules/auth/session";
import { getPlatformFeatureFlags } from "@/modules/features/flags";
import { checkOrgQuotaLimit } from "@/modules/subscriptions/plans";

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

function validateStaffBasics(formData: FormData) {
  const displayName = readField(formData, "displayName");
  const email = readField(formData, "email").toLowerCase();
  const phone = readField(formData, "phone");
  const roleKey = readField(formData, "roleKey") || "waiter";

  if (displayName.length < 2 || !email.includes("@")) {
    return { ok: false as const, message: "Enter a valid name and email address." };
  }
  if (!ASSIGNABLE_ROLES.has(roleKey)) {
    return { ok: false as const, message: "Choose a valid staff role." };
  }
  return { ok: true as const, displayName, email, phone, roleKey };
}

function validateStaffPassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Password must include at least one uppercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include at least one number.";
  return null;
}

async function authorizeStaffManager() {
  const flags = await getPlatformFeatureFlags();
  if (!flags.staff_invites) {
    return {
      ok: false as const,
      message: "Staff invites are currently turned off by Snaptech Admin.",
    };
  }
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return { ok: false as const, message: "Workspace not found." };
  }
  if (ctx.roleKey !== "owner" && ctx.roleKey !== "admin") {
    return {
      ok: false as const,
      message: "Only an Owner or Admin can manage team members.",
    };
  }
  return { ok: true as const, ctx, orgId: ctx.organizationId };
}

async function findExistingUserIdByEmail(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  email: string,
): Promise<string | null> {
  const { data: profile } = await admin
    .from("user_profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();
  return profile?.id ?? null;
}

async function linkMemberToOrg(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  params: { organizationId: string; userId: string; roleKey: string; invitedBy: string },
): Promise<boolean> {
  const { error } = await admin.from("organization_members").upsert(
    {
      organization_id: params.organizationId,
      user_id: params.userId,
      role_key: params.roleKey,
      is_active: true,
      invited_by: params.invitedBy,
    },
    { onConflict: "organization_id,user_id" },
  );
  return !error;
}

async function dispatchInviteEmail(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  email: string,
  displayName: string,
): Promise<{ sent: boolean; note: string }> {
  const origin = resolveLiveOriginFromHeaders(await headers());
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/set-password`,
    data: { full_name: displayName },
  });
  return error ? { sent: false, note: error.message } : { sent: true, note: "" };
}

function formatInviteResult(params: {
  displayName: string;
  email: string;
  roleKey: string;
  status: string;
  emailSent: boolean;
  emailNote: string;
}): StaffActionResult {
  const { displayName, email, roleKey, status, emailSent, emailNote } = params;
  if (status === "active") {
    return {
      ok: true,
      message: `${displayName} already has an account and was added to your team immediately as ${roleKey}.`,
    };
  }
  if (emailSent) {
    return {
      ok: true,
      message: `Invite email sent to ${email}! Clicking the link lets them set a password and join as ${roleKey}.`,
    };
  }
  return {
    ok: true,
    message: `Invite saved for ${displayName} (${roleKey}). Email could not be sent (${emailNote || "configure custom SMTP in Supabase"}). Use "Instant Login" to create their password immediately.`,
  };
}

export async function createStaffAccountAction(
  formData: FormData,
): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  const fields = validateStaffBasics(formData);
  if (!fields.ok) return fields;

  const password = readField(formData, "password");
  const passwordError = validateStaffPassword(password);
  if (passwordError) return { ok: false, message: passwordError };

  const quota = await checkOrgQuotaLimit(auth.orgId, "staff");
  if (!quota.allowed) {
    return { ok: false, message: quota.message ?? "Plan staff limit reached." };
  }

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  const existingUserId = await findExistingUserIdByEmail(admin, fields.email);

  let targetUserId = existingUserId;
  let reusedExisting = Boolean(existingUserId);

  if (!targetUserId) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: fields.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fields.displayName },
    });

    if (createErr || !created.user?.id) {
      return {
        ok: false,
        message: createErr?.message ?? "Could not create staff login right now.",
      };
    }
    targetUserId = created.user.id;
    reusedExisting = false;

    await admin.from("user_profiles").upsert(
      {
        id: targetUserId,
        email: fields.email,
        full_name: fields.displayName,
        phone: fields.phone || null,
      },
      { onConflict: "id" },
    );
  }

  const linked = await linkMemberToOrg(admin, {
    organizationId: auth.orgId,
    userId: targetUserId,
    roleKey: fields.roleKey,
    invitedBy: auth.ctx.userId,
  });

  if (!linked) {
    return { ok: false, message: "Account exists but could not be linked to this workspace." };
  }

  await supabase.from("staff_profiles").insert({
    organization_id: auth.orgId,
    outlet_id: auth.ctx.outletId,
    user_id: targetUserId,
    display_name: fields.displayName,
    email: fields.email,
    phone: fields.phone || null,
    role_key: fields.roleKey,
    status: "active",
    is_active: true,
  });

  await supabase.from("audit_logs").insert({
    organization_id: auth.orgId,
    outlet_id: auth.ctx.outletId,
    actor_user_id: auth.ctx.userId,
    action: "staff.created",
    entity_type: "staff_profile",
    metadata: { email: fields.email, role_key: fields.roleKey, reused_existing: reusedExisting },
  });

  revalidatePath("/dashboard/staff");
  if (reusedExisting) {
    return {
      ok: true,
      message: `${fields.displayName} already had a SnapTech account and was added as ${fields.roleKey}. Their existing password remains unchanged.`,
    };
  }
  return {
    ok: true,
    message: `Staff login created for ${fields.email} (${fields.roleKey}). Share the email & password so they can sign in right away.`,
  };
}

export async function inviteStaffAction(formData: FormData): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  const fields = validateStaffBasics(formData);
  if (!fields.ok) return fields;

  const quota = await checkOrgQuotaLimit(auth.orgId, "staff");
  if (!quota.allowed) {
    return { ok: false, message: quota.message ?? "Plan staff limit reached." };
  }

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  const existingUserId = await findExistingUserIdByEmail(admin, fields.email);

  let status = "invited";
  if (existingUserId) {
    const linked = await linkMemberToOrg(admin, {
      organizationId: auth.orgId,
      userId: existingUserId,
      roleKey: fields.roleKey,
      invitedBy: auth.ctx.userId,
    });
    if (linked) status = "active";
  }

  const { error: staffError } = await supabase.from("staff_profiles").insert({
    organization_id: auth.orgId,
    outlet_id: auth.ctx.outletId,
    user_id: existingUserId,
    display_name: fields.displayName,
    email: fields.email,
    phone: fields.phone || null,
    role_key: fields.roleKey,
    status,
    is_active: status === "active",
  });

  if (staffError) {
    return {
      ok: false,
      message: "Run migration 0012 in Supabase to enable staff invites.",
    };
  }

  const emailStatus =
    status === "invited"
      ? await dispatchInviteEmail(admin, fields.email, fields.displayName)
      : { sent: false, note: "" };

  await supabase.from("audit_logs").insert({
    organization_id: auth.orgId,
    outlet_id: auth.ctx.outletId,
    actor_user_id: auth.ctx.userId,
    action: "staff.invited",
    entity_type: "staff_profile",
    metadata: {
      email: fields.email,
      role_key: fields.roleKey,
      status,
      email_sent: emailStatus.sent,
    },
  });

  revalidatePath("/dashboard/staff");
  return formatInviteResult({
    displayName: fields.displayName,
    email: fields.email,
    roleKey: fields.roleKey,
    status,
    emailSent: emailStatus.sent,
    emailNote: emailStatus.note,
  });
}

export async function resendStaffInviteAction(
  inviteId: string,
): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  const supabase = await createSupabaseServerClient();
  const { data: invite } = await supabase
    .from("staff_profiles")
    .select("id, display_name, email, status")
    .eq("id", inviteId)
    .eq("organization_id", auth.orgId)
    .maybeSingle();

  if (!invite || invite.status !== "invited" || !invite.email) {
    return { ok: false, message: "Pending invite not found." };
  }

  const admin = createSupabaseAdminClient();
  const emailStatus = await dispatchInviteEmail(admin, invite.email, invite.display_name);
  if (!emailStatus.sent) {
    return {
      ok: false,
      message: `Email could not be sent (${emailStatus.note || "configure custom SMTP in Supabase"}). Use Instant Login instead.`,
    };
  }

  return {
    ok: true,
    message: `Invite link resent to ${invite.email}.`,
  };
}

export async function removeStaffInviteAction(
  inviteId: string,
): Promise<StaffActionResult> {
  const auth = await authorizeStaffManager();
  if (!auth.ok) return auth;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("staff_profiles")
    .delete()
    .eq("id", inviteId)
    .eq("organization_id", auth.orgId)
    .eq("status", "invited");

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/staff");
  return { ok: true, message: "Pending invite removed." };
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
    .eq("organization_id", auth.orgId)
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
    .eq("organization_id", auth.orgId);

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
    .eq("organization_id", auth.orgId)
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
    .eq("organization_id", auth.orgId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/staff");
  return { ok: true, message: isActive ? "Team member reactivated." : "Team member paused." };
}
