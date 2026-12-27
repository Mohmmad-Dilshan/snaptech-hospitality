import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseAdminClient } from "@/lib/database/supabase/admin";

/**
 * Automatically links any pending staff_profiles invites matching the signed-in user's
 * email into organization_members, so invited staff immediately join their venue upon
 * clicking their invite link OR signing up manually with that email.
 */
export async function claimPendingStaffInvites(
  userId: string,
  rawEmail: string,
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const email = rawEmail.trim().toLowerCase();
  if (!email.includes("@")) return false;

  const admin = createSupabaseAdminClient();
  const { data: invites, error } = await admin
    .from("staff_profiles")
    .select("id, organization_id, outlet_id, role_key")
    .eq("email", email)
    .eq("status", "invited")
    .limit(10);

  if (error || !invites || invites.length === 0) {
    return false;
  }

  let linkedAny = false;
  for (const invite of invites) {
    const { error: memberError } = await admin.from("organization_members").upsert(
      {
        organization_id: invite.organization_id,
        user_id: userId,
        role_key: invite.role_key || "waiter",
        is_active: true,
      },
      { onConflict: "organization_id,user_id" },
    );

    if (memberError) continue;

    await admin
      .from("staff_profiles")
      .update({
        user_id: userId,
        status: "active",
        is_active: true,
      })
      .eq("id", invite.id);

    await admin.from("audit_logs").insert({
      organization_id: invite.organization_id,
      outlet_id: invite.outlet_id,
      actor_user_id: userId,
      action: "staff.joined",
      entity_type: "staff_profile",
      entity_id: invite.id,
      metadata: { email, role_key: invite.role_key },
    });

    linkedAny = true;
  }

  return linkedAny;
}
