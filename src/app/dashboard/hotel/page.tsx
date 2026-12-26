import Link from "next/link";
import { QrCode } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import {
  GUEST_REQUEST_CATEGORIES,
  GUEST_REQUEST_STATUSES,
} from "@/modules/hotel/workflow";

export default function HotelPage() {
  return (
    <DashboardShell
      sectionLabel="Hospitality"
      title="Hotel Rooms & Services"
      subtitle="Room QR guest portal, service requests, and housekeeping coordination."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/hotel"
    >
      <div className="space-y-6">
        <div className="surface-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-foreground">Guest Request Workflow</h2>
              <p className="mt-0.5 text-sm text-muted">
                Every room QR request moves cleanly from submission to completion.
              </p>
            </div>
            <Link href="/dashboard/qr" className="btn-primary !py-2 !text-xs">
              <QrCode className="h-3.5 w-3.5" />
              Generate room QR
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {GUEST_REQUEST_STATUSES.map((status, idx) => (
              <span
                key={status}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold capitalize text-foreground"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-soft text-[10px] font-bold text-primary">
                  {idx + 1}
                </span>
                {status.replace("_", " ")}
              </span>
            ))}
          </div>
        </div>

        <section className="surface-panel rounded-2xl p-6">
          <h3 className="text-base font-bold text-foreground">Supported Guest Services</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {GUEST_REQUEST_CATEGORIES.map((cat) => (
              <div
                key={cat.key}
                className="rounded-xl border border-border bg-background/60 px-4 py-3 text-sm font-semibold text-foreground"
              >
                {cat.label}
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs text-muted">
            Reservation calendars, check-in/out, and folio billing are planned for the next
            hospitality expansion release.
          </p>
        </section>
      </div>
    </DashboardShell>
  );
}
