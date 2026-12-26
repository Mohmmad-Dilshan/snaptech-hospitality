import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";

export interface AuthenticatedMemberContext {
  userId: string;
  email: string;
  organizationId: string | null;
  organizationName: string | null;
  outletId: string | null;
  outletName: string | null;
  roleKey: string | null;
}

export async function getAuthenticatedContext(): Promise<AuthenticatedMemberContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id, role_key, organizations(name)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  const orgRel = membership?.organizations as
    | { name?: string }
    | { name?: string }[]
    | null
    | undefined;
  const orgName = Array.isArray(orgRel) ? orgRel[0]?.name ?? null : orgRel?.name ?? null;

  let outletId: string | null = null;
  let outletName: string | null = null;

  if (membership?.organization_id) {
    const { data: outlet } = await supabase
      .from("outlets")
      .select("id, name")
      .eq("organization_id", membership.organization_id)
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    outletId = outlet?.id ?? null;
    outletName = outlet?.name ?? null;
  }

  return {
    userId: user.id,
    email: user.email,
    organizationId: membership?.organization_id ?? null,
    organizationName: orgName,
    outletId,
    outletName,
    roleKey: membership?.role_key ?? null,
  };
}
