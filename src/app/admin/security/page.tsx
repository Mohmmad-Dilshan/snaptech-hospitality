import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminShellGate } from "@/components/admin/admin-shell-gate";
import { AdminMfaPanel } from "@/components/admin/admin-mfa-panel";

function AdminSecurityContent() {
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
    <Suspense fallback={<AdminLoadingState />}>
      <AdminSecurityContent />
    </Suspense>
  );
}
