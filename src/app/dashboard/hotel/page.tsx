import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import {
  GUEST_REQUEST_CATEGORIES,
  GUEST_REQUEST_STATUSES,
} from "@/modules/hotel/workflow";

export default function HotelPage() {
  return (
    <DashboardShell
      sectionLabel="Workspace"
      title="Hotel Rooms & Services"
      subtitle="Room QR guest portal, service requests, and housekeeping coordination."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/hotel"
    >
      <div className="space-y-6">
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Guest Request Workflow
              </h2>
              <p className="mt-1 text-sm text-muted">
                Every room QR request moves cleanly from submission to completion.
              </p>
            </div>
            <Link
              href="/dashboard/qr"
              className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-dark"
            >
              Generate room QR →
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {GUEST_REQUEST_STATUSES.map((status, idx) => (
              <span
                key={status}
                className="rounded-full border border-border bg-white/80 px-3.5 py-1.5 text-xs font-semibold capitalize text-foreground"
              >
                {idx + 1}. {status.replace("_", " ")}
              </span>
            ))}
          </div>
        </div>

        <section className="glass-panel rounded-3xl p-6">
          <h3 className="text-base font-semibold text-foreground">Supported Guest Services</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUEST_REQUEST_CATEGORIES.map((cat) => (
              <div
                key={cat.key}
                className="rounded-2xl border border-border/70 bg-white/75 px-4 py-3 text-sm font-medium text-foreground"
              >
                {cat.label}
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs text-muted">
            Full reservation calendars, check-in/out, and folio billing are planned in a future
            expansion release.
          </p>
        </section>
      </div>
    </DashboardShell>
  );
}
