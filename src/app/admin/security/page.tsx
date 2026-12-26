import { Suspense } from "react";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import { AdminMfaPanel } from "@/components/admin/admin-mfa-panel";

async function AdminSecurityContent() {
  return (
    <AdminShellGate
      title="2FA & Security"
      subtitle="Protect Master Admin with TOTP two-factor authentication."
      activeHref="/admin/security"
      allowAal1ForSecurityPage
    >
      {() => <AdminMfaPanel />}
    </AdminShellGate>
  );
}

export default function AdminSecurityPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-admin-bg text-xs text-white/70">
          Verifying admin session...
        </div>
      }
    >
      <AdminSecurityContent />
    </Suspense>
  );
}
