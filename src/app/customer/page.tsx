import Link from "next/link";
import { PortalHeader } from "@/components/shared/portal-header";

export default function CustomerPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Customer QR Portal"
        subtitle="Mobile-first, login-free menu and ordering portal."
      />
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-6 py-12">
        <div className="glass-panel w-full rounded-3xl p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold">
            QR
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Scan a valid table or room QR
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            QR links carry an opaque token verified server-side to load the exact outlet menu,
            table, or hotel room without requiring customers to log in or install an app.
          </p>
          <Link
            href="/dashboard/qr"
            className="mt-6 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            Generate a test QR
          </Link>
        </div>
      </main>
    </div>
  );
}
