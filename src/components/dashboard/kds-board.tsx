"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, RefreshCw } from "lucide-react";
import type { OrderStatus } from "@/config/app";
import {
  IncomingOrderToast,
  OrderSoundControls,
  useLiveAlertBell,
} from "@/components/dashboard/order-alert-controls";
import { updateOrderStatusAction } from "@/modules/orders/actions";

export interface KdsTicket {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  customerNotes: string | null;
  createdAt: string;
  items: Array<{ itemName: string; quantity: number }>;
}

const KDS_LANES: Array<{
  status: "pending" | "confirmed" | "preparing" | "ready";
  label: string;
  nextStatus: OrderStatus;
  nextLabel: string;
  accent: string;
  badge: string;
}> = [
  {
    status: "pending",
    label: "New Orders",
    nextStatus: "confirmed",
    nextLabel: "Accept",
    accent: "bg-amber-500",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    status: "confirmed",
    label: "Accepted",
    nextStatus: "preparing",
    nextLabel: "Start Prep",
    accent: "bg-blue-500",
    badge: "bg-blue-50 text-blue-800 border-blue-200",
  },
  {
    status: "preparing",
    label: "Preparing",
    nextStatus: "ready",
    nextLabel: "Mark Ready",
    accent: "bg-orange-500",
    badge: "bg-orange-50 text-orange-800 border-orange-200",
  },
  {
    status: "ready",
    label: "Ready",
    nextStatus: "served",
    nextLabel: "Served",
    accent: "bg-emerald-600",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
];

export function KdsBoard({ tickets }: Readonly<{ tickets: KdsTicket[] }>) {
  const router = useRouter();
  const [autoSync, setAutoSync] = useState(true);
  const [updating, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const ticketIds = useMemo(() => tickets.map((t) => t.id), [tickets]);
  const latestTicket = tickets[0]?.orderNumber ?? null;
  const bell = useLiveAlertBell({
    orderIds: ticketIds,
    latestOrderLabel: latestTicket,
  });

  useEffect(() => {
    if (!autoSync) return;
    const id = setInterval(() => {
      router.refresh();
    }, 8000);
    return () => clearInterval(id);
  }, [autoSync, router]);

  return (
    <div className="space-y-4">
      <IncomingOrderToast banner={bell.banner} onDismiss={bell.dismissBanner} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted">
          <strong className="text-foreground tabular-nums">{tickets.length}</strong> active{" "}
          {tickets.length === 1 ? "ticket" : "tickets"} in kitchen queue
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <OrderSoundControls
            soundEnabled={bell.soundEnabled}
            onToggleSound={bell.toggleSound}
            onTestBell={bell.testBell}
          />
          <button
            type="button"
            onClick={() => setAutoSync((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoSync
                ? "border-primary/25 bg-primary-soft text-primary"
                : "border-border bg-surface text-muted"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${autoSync ? "bg-primary" : "bg-muted/50"}`} />
            {autoSync ? "Live 8s" : "Sync paused"}
          </button>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="btn-secondary !p-1.5"
            aria-label="Refresh kitchen queue"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-2 text-xs font-semibold text-danger">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KDS_LANES.map((lane) => {
          const laneTickets = tickets.filter((t) => t.status === lane.status);
          return (
            <section
              key={lane.status}
              className="flex min-h-80 flex-col overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className={`h-1 w-full ${lane.accent}`} />
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-bold text-foreground">{lane.label}</h2>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${lane.badge}`}>
                  {laneTickets.length}
                </span>
              </div>

              {laneTickets.length === 0 ? (
                <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-muted">
                  All clear — no tickets
                </div>
              ) : (
                <div className="flex-1 space-y-3 bg-background/50 p-3">
                  {laneTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="rounded-xl border border-border bg-surface p-3.5 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-foreground">
                          {ticket.orderNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted tabular-nums">
                          <Clock className="h-3 w-3" />
                          {ticket.createdAt.slice(11, 16)}
                        </span>
                      </div>

                      <ul className="space-y-1.5 border-y border-border/80 py-2.5 text-sm">
                        {ticket.items.map((it) => (
                          <li
                            key={`${ticket.id}-${it.itemName}-${it.quantity}`}
                            className="flex items-start gap-2 text-foreground"
                          >
                            <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-surface-subtle px-1.5 py-0.5 text-xs font-bold tabular-nums">
                              {it.quantity}×
                            </span>
                            <span className="font-medium leading-snug">{it.itemName}</span>
                          </li>
                        ))}
                      </ul>

                      {ticket.customerNotes && (
                        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900">
                          {ticket.customerNotes}
                        </p>
                      )}

                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            setError(null);
                            const res = await updateOrderStatusAction(
                              ticket.id,
                              ticket.status,
                              lane.nextStatus,
                            );
                            if (!res.ok) setError(res.message);
                          })
                        }
                        className="btn-primary w-full !py-2 !text-xs"
                      >
                        {lane.nextLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
