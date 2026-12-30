import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AdminLoadingState } from "@/components/admin/admin-loading-state";
import { AdminPersistentShell } from "@/components/admin/admin-persistent-shell";

export const metadata: Metadata = {
  title: {
    default: "SnapTech Master Admin",
    template: "%s | SnapTech Admin",
  },
  robots: { index: false, follow: false },
  manifest: "/manifest-admin.json",
  appleWebApp: {
    capable: true,
    title: "SnapTech Admin",
    statusBarStyle: "black-translucent",
  },
  icons: {
    apple: "/icons/admin-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1b3f",
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminPersistentShell>
      <Suspense fallback={<AdminLoadingState />}>{children}</Suspense>
    </AdminPersistentShell>
  );
}
