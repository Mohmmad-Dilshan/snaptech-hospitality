import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getAdminAuthContext } from "@/modules/admin/auth";

interface AdminShellGateProps {
  readonly allowAal1ForSecurityPage?: boolean;
  readonly children: React.ReactNode;
}

/**
 * Strict, request-cached server-side Master Admin access guard rendered inside
 * the persistent /admin/layout.tsx shell:
 * - Logged-out visitors are redirected to /login.
 * - Non-admin users are redirected to /dashboard.
 * - Admins with enrolled 2FA at aal1 only see a verification prompt until 2FA completes.
 * - Never leaks tenant data before verification passes.
 */
export async function AdminShellGate({
  allowAal1ForSecurityPage = false,
  children,
}: AdminShellGateProps) {
  const auth = await getAdminAuthContext();

  if (auth.status === "unconfigured") {
    return (
      <div className="surface-panel mx-auto max-w-md rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="text-lg font-bold text-foreground">Authentication Unavailable</h2>
        <p className="text-sm text-muted">
          Connect Supabase environment variables to access Master Admin.
        </p>
        <Link href="/" className="btn-secondary !py-2 !text-xs">
          Back to Home
        </Link>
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
      <div className="surface-panel mx-auto max-w-md rounded-2xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-foreground">2FA Verification Required</h2>
        <p className="text-xs leading-relaxed text-muted">
          Your Master Admin account has two-factor authentication enabled. Verify your 6-digit
          authenticator code before opening this section.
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
    );
  }

  return <>{children}</>;
}
