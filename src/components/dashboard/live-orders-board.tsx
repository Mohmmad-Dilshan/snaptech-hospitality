"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import type { OrderStatus } from "@/config/app";
import { formatINR } from "@/lib/money";
import { ALLOWED_ORDER_TRANSITIONS } from "@/modules/orders/lifecycle";
import {
  IncomingOrderToast,
  OrderSoundControls,
  useLiveAlertBell,
} from "@/components/dashboard/order-alert-controls";
import {
  markOrderPaidAction,
  updateOrderStatusAction,
} from "@/modules/orders/actions";

export interface LiveOrderItemSummary {
  itemName: string;
  quantity: number;
  unitPriceMinorUnits: number;
}

export interface LiveOrderRow {
  id: string;
  orderNumber: string;
  orderSource: string;
  status: OrderStatus;
  paymentStatus: string;
  totalMinorUnits: number;
  customerNotes: string | null;
  createdAt: string;
  items?: LiveOrderItemSummary[];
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
  { key: "unpaid", label: "Unpaid" },
  { key: "completed", label: "Completed" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function LiveOrdersBoard({
  orders,
  alertIds = [],
}: Readonly<{ orders: LiveOrderRow[]; alertIds?: string[] }>) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [autoSync, setAutoSync] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [updating, startTransition] = useTransition();

  const orderIds = useMemo(() => orders.map((o) => o.id), [orders]);
  const latestOrderLabel = orders[0]?.orderNumber ?? null;
  const bell = useLiveAlertBell({
    orderIds,
    latestOrderLabel,
    alertIds,
  });

  useEffect(() => {
    if (!autoSync) return;
    const id = setInterval(() => {
      router.refresh();
    }, 8000);
    return () => clearInterval(id);
  }, [autoSync, router]);

  const counts = useMemo(() => {
    const active = orders.filter((o) =>
      ["pending", "confirmed", "preparing", "ready", "served"].includes(o.status),
    ).length;
    const pending = orders.filter((o) => o.status === "pending").length;
    const unpaid = orders.filter(
      (o) => o.paymentStatus !== "paid" && o.status !== "cancelled",
    ).length;
    const completed = orders.filter((o) => o.status === "completed").length;
    const revenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((acc, o) => acc + o.totalMinorUnits, 0);
    return { all: orders.length, active, pending, unpaid, completed, revenue };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === "active" && ["completed", "cancelled"].includes(o.status)) return false;
      if (filter === "pending" && o.status !== "pending") return false;
      if (filter === "unpaid" && (o.paymentStatus === "paid" || o.status === "cancelled")) {
        return false;
      }
      if (filter === "completed" && o.status !== "completed") return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !(o.customerNotes ?? "").toLowerCase().includes(q) &&
        !(o.items ?? []).some((it) => it.itemName.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [orders, filter, query]);

  const copyOrderNo = async (id: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-4">
      <IncomingOrderToast banner={bell.banner} onDismiss={bell.dismissBanner} />

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Active Now</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.active}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-warning">Pending</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.pending}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-danger">Unpaid</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.unpaid}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Order Value</p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums">
            {formatINR(counts.revenue).replace(".00", "")}
          </p>
        </div>
      </div>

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
              placeholder="Search order # or dish"
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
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
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${autoSync ? "bg-primary" : "bg-muted/50"}`} />
            {autoSync ? "Live 8s" : "Paused"}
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
        <output
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {feedback.text}
        </output>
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
              ? "Once a guest scans a table or room QR code and submits an order, it appears here automatically with all ordered dishes."
              : "Try switching filter tabs or clearing your search query."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const nextStatuses = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
            const isPaid = order.paymentStatus === "paid";
            const items = order.items ?? [];

            return (
              <div
                key={order.id}
                className={`surface-card rounded-2xl p-4 sm:p-5 space-y-3.5 ${
                  order.status === "pending"
                    ? "ring-2 ring-primary/25 border-primary/40"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyOrderNo(order.id, order.orderNumber)}
                        className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-foreground hover:text-primary"
                        title="Copy order number"
                      >
                        {order.orderNumber}
                        {copiedId === order.id ? (
                          <Check className="h-3 w-3 text-success" />
                        ) : (
                          <Copy className="h-3 w-3 text-muted/60" />
                        )}
                      </button>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[order.status]}`}
                      >
                        {order.status}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          isPaid ? "bg-success/10 text-success" : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        <Wallet className="h-3 w-3" />
                        {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-muted capitalize">
                      {order.orderSource.replaceAll("_", " ")} · {order.createdAt.slice(0, 10)} ·{" "}
                      {order.createdAt.slice(11, 16)} UTC
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-extrabold text-foreground tabular-nums">
                      {formatINR(order.totalMinorUnits)}
                    </p>
                    <p className="text-[11px] text-muted">incl. GST</p>
                  </div>
                </div>

                {/* Itemized dishes */}
                {items.length > 0 && (
                  <ul className="divide-y divide-border/70 rounded-xl border border-border bg-background/60 px-3.5 py-1 text-xs">
                    {items.map((it) => (
                      <li
                        key={`${order.id}-${it.itemName}-${it.quantity}`}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <span className="flex items-center gap-2 text-foreground">
                          <span className="inline-flex min-w-6 justify-center rounded-md bg-surface px-1.5 py-0.5 font-bold tabular-nums border border-border">
                            {it.quantity}×
                          </span>
                          <span className="font-semibold">{it.itemName}</span>
                        </span>
                        {it.unitPriceMinorUnits > 0 && (
                          <span className="text-muted tabular-nums">
                            {formatINR(it.unitPriceMinorUnits * it.quantity).replace(".00", "")}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {order.customerNotes && (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    Kitchen note: {order.customerNotes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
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
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await markOrderPaidAction(order.id, "card");
                            setFeedback({ ok: res.ok, text: res.message });
                          })
                        }
                        className="rounded-xl border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success hover:bg-success/20 disabled:opacity-50"
                      >
                        Paid Card
                      </button>
                    </>
                  )}
                  <div className="flex flex-wrap gap-2 sm:ml-auto">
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
