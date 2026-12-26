import { Suspense } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  HotelRoomsManager,
  type HotelRoomRow,
} from "@/components/dashboard/hotel-rooms-manager";
import { BUSINESS_DASHBOARD_NAV } from "@/config/navigation";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import { getAuthenticatedContext } from "@/modules/auth/session";
import type { RoomStatusValue } from "@/modules/hotel/actions";
import { GUEST_REQUEST_CATEGORIES } from "@/modules/hotel/workflow";

async function HotelRoomsLiveContent() {
  const ctx = await getAuthenticatedContext();
  if (!ctx?.organizationId) {
    return (
      <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-foreground">Sign in to manage hotel rooms</h2>
        <p className="text-sm text-muted">
          Add rooms, track housekeeping status, and generate room service QR cards.
        </p>
        <Link href="/login" className="btn-primary !py-2 !text-xs">
          Sign in
        </Link>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("rooms")
    .select("id, room_number, floor_label, status")
    .eq("organization_id", ctx.organizationId)
    .order("room_number", { ascending: true })
    .limit(200);

  const rooms: HotelRoomRow[] = (data ?? []).map((row) => ({
    id: row.id,
    roomNumber: row.room_number,
    floorLabel: row.floor_label,
    status: row.status as RoomStatusValue,
  }));

  return (
    <div className="space-y-5">
      <HotelRoomsManager rooms={rooms} />

      <section className="surface-panel rounded-2xl p-4 sm:p-6">
        <h3 className="text-base font-bold text-foreground">Room QR Services</h3>
        <p className="mt-0.5 text-xs text-muted">
          Guests scanning a room QR can order food or request any service below.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GUEST_REQUEST_CATEGORIES.map((cat) => (
            <div
              key={cat.key}
              className="rounded-xl border border-border bg-background/60 px-3 py-2.5 text-xs font-semibold text-foreground"
            >
              {cat.label}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function HotelPage() {
  return (
    <DashboardShell
      sectionLabel="Business"
      title="Hotel Rooms"
      subtitle="Add rooms, update cleaning status, and generate Room Service QR codes."
      navItems={BUSINESS_DASHBOARD_NAV}
      activeHref="/dashboard/hotel"
    >
      <Suspense
        fallback={
          <div className="surface-panel rounded-2xl p-6 text-sm text-muted">
            Loading rooms...
          </div>
        }
      >
        <HotelRoomsLiveContent />
      </Suspense>
    </DashboardShell>
  );
}
