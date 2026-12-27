"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";
import {
  getVerifiedPlatformAdmin,
  type AdminActionResult,
} from "@/modules/admin/actions";

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be 128 characters or fewer.");

function forbiddenResult(): AdminActionResult {
  return {
    ok: false,
    message: "Forbidden: Platform Admin access (and 2FA if enrolled) required.",
  };
}

function revalidateUserAdminPaths(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/organizations");
  revalidatePath("/admin/security");
  revalidatePath("/admin/audit-logs");
}

export async function updatePlatformUserAction(
  targetUserId: string,
  input: { fullName: string; email: string },
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!targetUserId) {
    return { ok: false, message: "Missing user ID." };
  }

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid user details.",
    };
  }

  const admin = createSupabaseAdminClient();

  // Check duplicate email against other profiles
  const { data: conflict } = await admin
    .from("user_profiles")
    .select("id")
    .eq("email", parsed.data.email)
    .neq("id", targetUserId)
    .maybeSingle();

  if (conflict) {
    return { ok: false, message: `Email "${parsed.data.email}" is already in use.` };
  }

  const { error: authErr } = await admin.auth.admin.updateUserById(targetUserId, {
    email: parsed.data.email,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });

  if (authErr) {
    return { ok: false, message: authErr.message };
  }

  const { error: profileErr } = await admin
    .from("user_profiles")
    .update({
      full_name: parsed.data.fullName,
      email: parsed.data.email,
    })
    .eq("id", targetUserId);

  if (profileErr) {
    return { ok: false, message: profileErr.message };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "user.updated",
    entity_type: "user_profile",
    entity_id: targetUserId,
    metadata: {
      target_email: parsed.data.email,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  revalidateUserAdminPaths();
  return { ok: true, message: `Updated account for ${parsed.data.fullName}.` };
}

export async function resetPlatformUserPasswordAction(
  targetUserId: string,
  newPassword: string,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!targetUserId) {
    return { ok: false, message: "Missing user ID." };
  }

  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid password.",
    };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.updateUserById(targetUserId, {
    password: parsed.data,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  // Never log password values in audit logs.
  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "user.password_reset",
    entity_type: "user_profile",
    entity_id: targetUserId,
    metadata: { actor_email: adminUser.email, aal: adminUser.aal },
  });

  revalidatePath("/admin/audit-logs");
  return {
    ok: true,
    message: "Password updated successfully. Share the new password securely with the user.",
  };
}

export async function deletePlatformUserAction(
  targetUserId: string,
): Promise<AdminActionResult> {
  const adminUser = await getVerifiedPlatformAdmin();
  if (!adminUser) return forbiddenResult();

  if (!targetUserId) {
    return { ok: false, message: "Missing user ID." };
  }

  if (targetUserId === adminUser.id) {
    return { ok: false, message: "You cannot delete your own logged-in admin account." };
  }

  const admin = createSupabaseAdminClient();
  const { data: targetProfile } = await admin
    .from("user_profiles")
    .select("email, is_platform_admin")
    .eq("id", targetUserId)
    .maybeSingle();

  if (targetProfile?.is_platform_admin) {
    const { count } = await admin
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("is_platform_admin", true);
    if ((count ?? 0) <= 1) {
      return { ok: false, message: "Cannot delete the last remaining Master Admin." };
    }
  }

  const { error } = await admin.auth.admin.deleteUser(targetUserId);
  if (error) {
    return { ok: false, message: error.message };
  }

  await admin.from("audit_logs").insert({
    actor_user_id: adminUser.id,
    action: "user.deleted",
    entity_type: "user_profile",
    entity_id: targetUserId,
    metadata: {
      target_email: targetProfile?.email ?? null,
      actor_email: adminUser.email,
      aal: adminUser.aal,
    },
  });

  revalidateUserAdminPaths();
  const emailSuffix = targetProfile?.email ? ` (${targetProfile.email})` : "";
  return {
    ok: true,
    message: `Deleted user account${emailSuffix}.`,
  };
}
