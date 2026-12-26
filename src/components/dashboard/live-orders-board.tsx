"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import type { OrderStatus } from "@/config/app";
import { formatINR } from "@/lib/money";
import { ALLOWED_ORDER_TRANSITIONS } from "@/modules/orders/lifecycle";
import {
  markOrderPaidAction,
  updateOrderStatusAction,
} from "@/modules/orders/actions";

export interface LiveOrderRow {
  id: string;
  orderNumber: string;
  orderSource: string;
  status: OrderStatus;
  paymentStatus: string;
  totalMinorUnits: number;
  customerNotes: string | null;
  createdAt: string;
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-blue-200 bg-blue-50 text-blue-800",
  preparing: "border-orange-200 bg-orange-50 text-orange-800",
  ready: "border-emerald-200 bg-emerald-50 text-emerald-800",
  served: "border-teal-200 bg-teal-50 text-teal-800",
  completed: "border-border bg-surface-subtle text-muted",
  cancelled: "border-red-200 bg-red-50 text-danger",
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "pending", label: "Pending" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function LiveOrdersBoard({ orders }: { orders: LiveOrderRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [autoSync, setAutoSync] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updating, startTransition] = useTransition();

  useEffect(() => {
    if (!autoSync) return;
    const id = setInterval(() => {
      router.refresh();
    }, 15000);
    return () => clearInterval(id);
  }, [autoSync, router]);

  const counts = useMemo(() => {
    const active = orders.filter((o) =>
      ["pending", "confirmed", "preparing", "ready", "served"].includes(o.status),
    ).length;
    const pending = orders.filter((o) => o.status === "pending").length;
    const completed = orders.filter((o) => o.status === "completed").length;
    const cancelled = orders.filter((o) => o.status === "cancelled").length;
    return { all: orders.length, active, pending, completed, cancelled };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "active" && ["completed", "cancelled"].includes(o.status)) return false;
      if (filter === "pending" && o.status !== "pending") return false;
      if (filter === "completed" && o.status !== "completed") return false;
      if (filter === "cancelled" && o.status !== "cancelled") return false;
      if (q && !o.orderNumber.toLowerCase().includes(q) && !(o.customerNotes ?? "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [orders, filter, query]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-white"
                    : "bg-background text-muted hover:bg-surface-subtle hover:text-foreground"
                }`}
              >
                {tab.label}
                <span className={`tabular-nums text-[11px] ${active ? "text-white/80" : "text-muted/80"}`}>
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order #"
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setAutoSync((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoSync
                ? "border-primary/25 bg-primary-soft text-primary"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${autoSync ? "bg-primary" : "bg-muted/50"}`} />
            {autoSync ? "Auto-sync 15s" : "Sync paused"}
          </button>
          <button
            type="button"
            onClick={() => router.refresh()}
            aria-label="Refresh orders"
            className="btn-secondary !p-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {feedback.text}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="surface-panel rounded-2xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-foreground">
            {orders.length === 0 ? "No orders yet" : "No matching orders"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
            {orders.length === 0
              ? "Once a guest scans a table or room QR code and submits an order, it appears here automatically."
              : "Try switching filter tabs or clearing your search query."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const nextStatuses = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
            const isPaid = order.paymentStatus === "paid";
            return (
              <div
                key={order.id}
                className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-mono text-sm font-bold text-foreground">
                      {order.orderNumber}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        STATUS_BADGE[order.status]
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted">
                      {order.orderSource.replace("_", " ")}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        isPaid
                          ? "bg-success/10 text-success"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      <Wallet className="h-3 w-3" />
                      {order.paymentStatus}
                    </span>
                  </div>

                  {order.customerNotes && (
                    <p className="rounded-lg bg-background px-3 py-1.5 text-xs text-foreground">
                      Note: {order.customerNotes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                    <span className="font-bold text-foreground tabular-nums">
                      {formatINR(order.totalMinorUnits)}
                    </span>
                    <span>·</span>
                    <span>{order.createdAt.slice(11, 16)} UTC</span>
                    <span>·</span>
                    <span>{order.createdAt.slice(0, 10)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isPaid && order.status !== "cancelled" && (
                    <>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await markOrderPaidAction(order.id, "cash");
                            setFeedback({ ok: res.ok, text: res.message });
                          })
                        }
                        className="rounded-xl border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success hover:bg-success/20 disabled:opacity-50"
                      >
                        Paid Cash
                      </button>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await markOrderPaidAction(order.id, "upi");
                            setFeedback({ ok: res.ok, text: res.message });
                          })
                        }
                        className="rounded-xl border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success hover:bg-success/20 disabled:opacity-50"
                      >
                        Paid UPI
                      </button>
                    </>
                  )}
                  {nextStatuses.map((next) => (
                    <button
                      key={next}
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await updateOrderStatusAction(order.id, order.status, next);
                          setFeedback({ ok: res.ok, text: res.message });
                        })
                      }
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors disabled:opacity-50 ${
                        next === "cancelled"
                          ? "border border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                          : "bg-primary text-white hover:bg-primary-dark"
                      }`}
                    >
                      {next === "cancelled" ? "Cancel" : `Mark ${next}`}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
