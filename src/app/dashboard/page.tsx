import { PortalHeader } from "@/components/shared/portal-header";

const MODULES = [
  "Outlets & Settings",
  "Digital Menu",
  "QR Management",
  "Tables & Floors",
  "Orders",
  "Kitchen Display (KDS)",
  "Billing & Payments",
  "Staff & Permissions",
  "Inventory",
  "CRM",
  "Analytics",
  "Subscription",
];

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PortalHeader
        title="Business Dashboard"
        subtitle="Tenant-isolated operations portal shell (no mock business data)."
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <div className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-foreground">Planned Restaurant MVP Modules</h2>
          <p className="mt-1 text-sm text-muted">
            Live metrics and data views will appear once Supabase authentication and Phase 1–4 modules are connected.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {MODULES.map((name) => (
              <div
                key={name}
                className="rounded-lg border border-border bg-background px-4 py-3 text-sm font-medium text-foreground"
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
