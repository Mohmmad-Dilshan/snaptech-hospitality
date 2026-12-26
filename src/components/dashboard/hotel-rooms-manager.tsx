"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { BedDouble, Plus, QrCode, Search, Trash2 } from "lucide-react";
import {
  createRoomAction,
  deleteRoomAction,
  updateRoomStatusAction,
  type HotelActionResult,
  type RoomStatusValue,
} from "@/modules/hotel/actions";

export interface HotelRoomRow {
  id: string;
  roomNumber: string;
  floorLabel: string | null;
  status: RoomStatusValue;
}

const ROOM_STATUS_OPTIONS: readonly {
  value: RoomStatusValue;
  label: string;
  badge: string;
}[] = [
  { value: "available", label: "Available", badge: "border-success/25 bg-success/10 text-success" },
  { value: "occupied", label: "Occupied", badge: "border-primary/25 bg-primary-soft text-primary" },
  { value: "dirty", label: "Dirty", badge: "border-amber-200 bg-amber-50 text-amber-800" },
  { value: "cleaning", label: "Cleaning", badge: "border-sky-200 bg-sky-50 text-sky-800" },
  { value: "maintenance", label: "Maint.", badge: "border-red-200 bg-red-50 text-danger" },
];

const FILTER_OPTIONS = ["all", "available", "occupied", "dirty", "cleaning", "maintenance"] as const;

export function HotelRoomsManager({
  rooms,
}: Readonly<{
  rooms: HotelRoomRow[];
}>) {
  const [filter, setFilter] = useState<(typeof FILTER_OPTIONS)[number]>("all");
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<HotelActionResult | null>(null);
  const [updating, startTransition] = useTransition();
  const [createState, createAction, creating] = useActionState(createRoomAction, null);

  const counts = useMemo(() => {
    const available = rooms.filter((r) => r.status === "available").length;
    const occupied = rooms.filter((r) => r.status === "occupied").length;
    const attention = rooms.filter(
      (r) => r.status === "dirty" || r.status === "cleaning" || r.status === "maintenance",
    ).length;
    return { total: rooms.length, available, occupied, attention };
  }, [rooms]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((room) => {
      if (filter !== "all" && room.status !== filter) return false;
      if (
        q &&
        !room.roomNumber.toLowerCase().includes(q) &&
        !(room.floorLabel ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rooms, filter, query]);

  return (
    <div className="space-y-5">
      {/* Compact KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted sm:text-[11px]">
            Total Rooms
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.total}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-success sm:text-[11px]">
            Available
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.available}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary sm:text-[11px]">
            Occupied
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.occupied}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 sm:text-[11px]">
            Attention
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.attention}
          </p>
        </div>
      </div>

      {/* Add Room form */}
      <form action={createAction} className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-foreground">Add Hotel Room</h2>
          <p className="text-xs text-muted">
            Add rooms to track housekeeping status and generate Room Service QR codes in one tap.
          </p>
        </div>

        {createState && (
          <output
            className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              createState.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-danger/25 bg-danger/10 text-danger"
            }`}
          >
            {createState.message}
          </output>
        )}

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="room-number" className="block text-xs font-semibold text-foreground">
              Room number
            </label>
            <input
              id="room-number"
              name="roomNumber"
              required
              placeholder="e.g. 101, 204, Suite A"
              className="input-field mt-1.5"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="room-floor" className="block text-xs font-semibold text-foreground">
              Floor / Wing <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="room-floor"
              name="floorLabel"
              placeholder="e.g. 1st Floor, East Wing"
              className="input-field mt-1.5"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <button type="submit" disabled={creating} className="btn-primary h-[42px] w-full !text-xs">
              <Plus className="h-4 w-4" />
              {creating ? "Adding..." : "Add Room"}
            </button>
          </div>
        </div>
      </form>

      {/* Rooms list & filters */}
      <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_OPTIONS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                  filter === tab
                    ? "bg-primary text-white"
                    : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rooms..."
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        {feedback && (
          <output
            className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-danger/25 bg-danger/10 text-danger"
            }`}
          >
            {feedback.message}
          </output>
        )}

        {filtered.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <BedDouble className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">No rooms found</p>
            <p className="text-xs text-muted">
              Add your first hotel room above to track status and generate room QR codes.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((room) => {
              const currentMeta =
                ROOM_STATUS_OPTIONS.find((s) => s.value === room.status) ?? ROOM_STATUS_OPTIONS[0];
              const roomLabel = `Room ${room.roomNumber}`;
              const qrHref = `/dashboard/qr?type=room&label=${encodeURIComponent(roomLabel)}`;

              return (
                <div
                  key={room.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-foreground">
                        Room {room.roomNumber}
                      </h3>
                      <p className="text-xs text-muted">{room.floorLabel ?? "Main building"}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${currentMeta.badge}`}
                    >
                      {currentMeta.label}
                    </span>
                  </div>

                  {/* One-tap status selector */}
                  <div className="flex flex-wrap gap-1.5">
                    {ROOM_STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={updating || room.status === opt.value}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await updateRoomStatusAction(room.id, opt.value);
                            setFeedback(res);
                          })
                        }
                        className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                          room.status === opt.value
                            ? opt.badge
                            : "border-border bg-surface text-muted hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 border-t border-border/70 pt-3">
                    <Link href={qrHref} className="btn-secondary !h-8 flex-1 !text-xs">
                      <QrCode className="h-3.5 w-3.5" />
                      Create Room QR
                    </Link>
                    <button
                      type="button"
                      disabled={updating}
                      aria-label={`Delete Room ${room.roomNumber}`}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteRoomAction(room.id);
                          setFeedback(res);
                        })
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:border-danger/35 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
