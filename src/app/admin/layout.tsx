import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminPersistentShell } from "@/components/admin/admin-persistent-shell";

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminPersistentShell>
      <Suspense fallback={<AdminLoadingState />}>{children}</Suspense>
    </AdminPersistentShell>
  );
}
