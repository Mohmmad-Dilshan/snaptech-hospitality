import { cache } from "react";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";

export interface PlatformAdminUser {
  id: string;
  email: string;
  mfaEnrolled: boolean;
  aal: "aal1" | "aal2";
}

export type AdminAuthResult =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "mfa_required"; admin: PlatformAdminUser }
  | { status: "verified"; admin: PlatformAdminUser };

/**
 * Request-cached Master Admin auth resolver.
 * Collapses the previous 6 sequential Supabase calls down to 2 round-trips:
 *   1) Single auth.getUser()
 *   2) Parallel user_profiles + mfa.listFactors() + mfa.getAuthenticatorAssuranceLevel()
 */
export const getAdminAuthContext = cache(async (): Promise<AdminAuthResult> => {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured" };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { status: "unauthenticated" };
  }

  const [profileRes, factorsRes, aalRes] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("is_platform_admin")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  if (!profileRes.data?.is_platform_admin) {
    return { status: "forbidden" };
  }

  const hasVerifiedTotp = (factorsRes.data?.totp ?? []).some(
    (f) => f.status === "verified",
  );
  const currentAal: "aal1" | "aal2" =
    aalRes.data?.currentLevel === "aal2" ? "aal2" : "aal1";

  const admin: PlatformAdminUser = {
    id: user.id,
    email: user.email,
    mfaEnrolled: hasVerifiedTotp,
    aal: currentAal,
  };

  if (hasVerifiedTotp && currentAal !== "aal2") {
    return { status: "mfa_required", admin };
  }

  return { status: "verified", admin };
});
