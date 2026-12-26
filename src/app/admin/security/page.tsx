import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AdminMfaPanel } from "@/components/admin/admin-mfa-panel";
import { SUPER_ADMIN_NAV } from "@/config/admin-nav";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";

async function AdminSecurityContent() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="text-lg font-bold text-foreground">Authentication Unavailable</h2>
        <p className="text-sm text-muted">
          Connect Supabase environment variables to configure Master Admin two-factor
          authentication.
        </p>
        <Link href="/dashboard" className="btn-secondary !py-2 !text-xs">
          Open Business App
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h2 className="text-lg font-bold text-foreground">Sign in required</h2>
        <p className="text-sm text-muted">
          Sign in with your SnapTech Digital platform admin account to manage 2FA.
        </p>
        <Link href="/login" className="btn-dark !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("is_platform_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) {
    return (
      <div className="surface-panel mx-auto max-w-lg rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="mx-auto h-8 w-8 text-danger" />
        <h2 className="text-lg font-bold text-foreground">Access Restricted</h2>
        <p className="text-sm text-muted">
          Only platform administrators can configure Master Admin 2FA.
        </p>
        <Link href="/dashboard" className="btn-secondary !py-2 !text-xs">
          Open Business App
        </Link>
      </div>
    );
  }

  return <AdminMfaPanel />;
}

export default function AdminSecurityPage() {
  return (
    <DashboardShell
      sectionLabel="Super Admin"
      title="2FA & Security"
      subtitle="Protect Master Admin with TOTP two-factor authentication."
      navItems={SUPER_ADMIN_NAV}
      activeHref="/admin/security"
      variant="admin"
      showTrialCard={false}
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading security...
          </div>
        }
      >
        <AdminSecurityContent />
      </Suspense>
    </DashboardShell>
  );
}
