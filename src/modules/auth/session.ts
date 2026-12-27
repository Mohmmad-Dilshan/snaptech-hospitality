import { cache } from "react";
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

type NestedOutlet = {
  id: string;
  name: string;
  is_active?: boolean | null;
  created_at?: string | null;
};

type NestedOrg = {
  name?: string;
  outlets?: NestedOutlet[] | null;
};

/**
 * Memoized per server render pass via React.cache() and joins organization + outlets
 * into a single PostgREST query to avoid sequential round-trips on every dashboard page.
 */
export const getAuthenticatedContext = cache(
  async (): Promise<AuthenticatedMemberContext | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user?.email) {
      return null;
    }

    let { data: membership } = await supabase
      .from("organization_members")
      .select(
        "organization_id, role_key, organizations(name, outlets(id, name, is_active, created_at))",
      )
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();

    if (!membership) {
      const { claimPendingStaffInvites } = await import("@/modules/staff/claim-invite");
      const linked = await claimPendingStaffInvites(user.id, user.email);
      if (linked) {
        const retry = await supabase
          .from("organization_members")
          .select(
            "organization_id, role_key, organizations(name, outlets(id, name, is_active, created_at))",
          )
          .eq("user_id", user.id)
          .eq("is_active", true)
          .limit(1)
          .maybeSingle();
        membership = retry.data;
      }
    }

    const orgRel = membership?.organizations as NestedOrg | NestedOrg[] | null | undefined;
    const orgObj = Array.isArray(orgRel) ? orgRel[0] : orgRel;
    const orgName = orgObj?.name ?? null;

    const activeOutlets = (orgObj?.outlets ?? [])
      .filter((o) => o.is_active !== false)
      .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""));
    const primaryOutlet = activeOutlets[0] ?? null;

    return {
      userId: user.id,
      email: user.email,
      organizationId: membership?.organization_id ?? null,
      organizationName: orgName,
      outletId: primaryOutlet?.id ?? null,
      outletName: primaryOutlet?.name ?? null,
      roleKey: membership?.role_key ?? null,
    };
  },
);
