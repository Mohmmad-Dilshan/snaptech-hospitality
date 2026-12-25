import { PortalHeader } from "@/components/shared/portal-header";

export default function CustomerPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Customer QR Portal"
        subtitle="Mobile-first, login-free menu and ordering portal (Phase 2 & 3)."
      />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <div className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">Scan a valid table or room QR</h2>
          <p className="mt-2 text-sm text-muted">
            In Phase 2, QR links will resolve opaque, non-guessable tokens on the server to load
            the exact organization, outlet, menu, and resource context.
          </p>
        </div>
      </main>
    </div>
  );
}
