import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import {
  getAdminAuthContext,
  type PlatformAdminUser,
} from "@/modules/admin/auth";

interface AdminShellGateProps {
  readonly title: string;
  readonly subtitle: string;
  readonly activeHref: string;
  readonly allowAal1ForSecurityPage?: boolean;
  readonly children: (adminUser: PlatformAdminUser) => React.ReactNode;
}

/**
 * Strict, fast server-side Master Admin gate (2 parallel round-trips max):
 * - Logged-out visitors are immediately redirected to /login.
 * - Non-admin users are immediately redirected to /dashboard.
 * - Platform admins with enrolled 2FA at aal1 only see a standalone verification card
 *   until 2FA completes.
 */
export async function AdminShellGate({
  title,
  subtitle,
  activeHref,
  allowAal1ForSecurityPage = false,
  children,
}: AdminShellGateProps) {
  const auth = await getAdminAuthContext();

  if (auth.status === "unconfigured") {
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

  if (auth.status === "unauthenticated") {
    redirect("/login");
  }

  if (auth.status === "forbidden") {
    redirect("/dashboard");
  }

  if (auth.status === "mfa_required" && !allowAal1ForSecurityPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="surface-panel w-full max-w-md rounded-2xl p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-foreground">2FA Verification Required</h1>
          <p className="text-xs leading-relaxed text-muted">
            Your Master Admin account has two-factor authentication enabled. Verify your 6-digit
            authenticator code before opening the console.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Link href="/admin/security" className="btn-primary !h-9 !px-4 !text-xs">
              Verify 2FA Code
            </Link>
            <Link href="/dashboard" className="btn-secondary !h-9 !px-4 !text-xs">
              Business App
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
      {children(auth.admin)}
    </DashboardShell>
  );
}
