import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import {
  getVerifiedPlatformAdmin,
  type PlatformAdminUser,
} from "@/modules/admin/actions";

interface AdminShellGateProps {
  readonly title: string;
  readonly subtitle: string;
  readonly activeHref: string;
  readonly allowAal1ForSecurityPage?: boolean;
  readonly children: (adminUser: PlatformAdminUser) => React.ReactNode;
}

/**
 * Strict server-side Master Admin gate:
 * - Logged-out visitors are immediately redirected to /login (never shown the admin shell).
 * - Non-admin users are immediately redirected to /dashboard.
 * - Platform admins with enrolled 2FA at aal1 only see a standalone verification card
 *   (no sidebar or tenant data) until 2FA completes.
 */
export async function AdminShellGate({
  title,
  subtitle,
  activeHref,
  allowAal1ForSecurityPage = false,
  children,
}: AdminShellGateProps) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="surface-panel w-full max-w-md rounded-2xl p-8 text-center space-y-3">
          <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
          <h1 className="text-lg font-bold text-foreground">Authentication Unavailable</h1>
          <p className="text-sm text-muted">
            Connect Supabase environment variables to access Master Admin.
          </p>
          <Link href="/" className="btn-secondary !py-2 !text-xs">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) {
    redirect("/dashboard");
  }

  const verified = await getVerifiedPlatformAdmin();

  if (!verified && !allowAal1ForSecurityPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-admin-bg p-6 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1a1d21] p-8 text-center space-y-4 shadow-2xl">
          <ShieldAlert className="mx-auto h-9 w-9 text-amber-400" />
          <h1 className="text-lg font-bold">2FA Verification Required</h1>
          <p className="text-xs leading-relaxed text-white/70">
            Your platform admin account has two-factor authentication enabled. Verify your 6-digit
            authenticator code before opening the Master Admin console.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Link
              href="/admin/security"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#111315] hover:bg-amber-300"
            >
              Verify 2FA Code
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/5"
            >
              Business App
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const effectiveAdmin: PlatformAdminUser = verified ?? {
    id: user.id,
    email: user.email,
    mfaEnrolled: true,
    aal: "aal1",
  };

  return (
    <DashboardShell
      sectionLabel="Super Admin"
      title={title}
      subtitle={subtitle}
      navItems={SUPER_ADMIN_NAV}
      activeHref={activeHref}
      variant="admin"
      showTrialCard={false}
    >
      {children(effectiveAdmin)}
    </DashboardShell>
  );
}
