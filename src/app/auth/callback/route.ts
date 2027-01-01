import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { resolveLiveOriginFromHeaders } from "@/lib/url/request-origin";
import { resolveSafeRedirectPath } from "@/lib/url/safe-redirect";
import { claimPendingStaffInvites } from "@/modules/staff/claim-invite";

const PASSWORD_SETUP_TYPES = new Set<string>(["invite", "recovery"]);
const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "invite",
  "recovery",
  "signup",
  "email",
  "magiclink",
  "email_change",
]);

function resolveDestination(
  otpType: string | null,
  explicitNext: string | null,
  isPlatformAdmin: boolean,
): string {
  if (otpType && PASSWORD_SETUP_TYPES.has(otpType)) {
    return "/set-password";
  }
  if (explicitNext) {
    return resolveSafeRedirectPath(explicitNext, "/dashboard");
  }
  return isPlatformAdmin ? "/admin" : "/dashboard";
}

export async function GET(request: NextRequest) {
  const origin = resolveLiveOriginFromHeaders(request.headers);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const explicitNext = searchParams.get("next");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login?auth_error=link_expired`);
  }

  const supabase = await createSupabaseServerClient();
  let exchanged = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    exchanged = !error;
  } else if (
    tokenHash &&
    otpType &&
    ALLOWED_OTP_TYPES.has(otpType as EmailOtpType)
  ) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType as EmailOtpType,
    });
    exchanged = !error;
  }

  if (!exchanged) {
    return NextResponse.redirect(`${origin}/login?auth_error=link_expired`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isPlatformAdmin = false;
  if (user?.id && user.email) {
    await claimPendingStaffInvites(user.id, user.email);
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("is_platform_admin")
      .eq("id", user.id)
      .maybeSingle();
    isPlatformAdmin = Boolean(profile?.is_platform_admin);
  }

  const destination = resolveDestination(otpType, explicitNext, isPlatformAdmin);
  return NextResponse.redirect(`${origin}${destination}`);
}
