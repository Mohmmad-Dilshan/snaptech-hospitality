"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { OrderStatus } from "@/config/app";
import { formatINR } from "@/lib/money";
import {
  IncomingOrderToast,
  OrderSoundControls,
  useLiveAlertBell,
} from "@/components/dashboard/order-alert-controls";
import { OrderTicketCard } from "@/components/dashboard/order-ticket-card";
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
  tableLabel?: string | null;
  status: OrderStatus;
  paymentStatus: string;
  totalMinorUnits: number;
  customerNotes: string | null;
  createdAt: string;
  items?: LiveOrderItemSummary[];
}

const FILTERS = [
  { key: "active", label: "Active" },
  { key: "pending", label: "New" },
  { key: "unpaid", label: "Unpaid" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

function isOrderActive(status: OrderStatus): boolean {
  return status !== "completed" && status !== "cancelled";
}

function matchesOrderFilter(order: LiveOrderRow, filter: FilterKey, query: string): boolean {
  if (filter === "active" && !isOrderActive(order.status)) return false;
  if (filter === "pending" && order.status !== "pending") return false;
  if (filter === "unpaid" && (order.paymentStatus === "paid" || order.status === "cancelled")) {
    return false;
  }
  if (filter === "completed" && order.status !== "completed") return false;

  const q = query.trim().toLowerCase();
  if (
    q &&
    !order.orderNumber.toLowerCase().includes(q) &&
    !(order.tableLabel ?? "").toLowerCase().includes(q) &&
    !(order.customerNotes ?? "").toLowerCase().includes(q) &&
    !(order.items ?? []).some((it) => it.itemName.toLowerCase().includes(q))
  ) {
    return false;
  }
  return true;
}

export function LiveOrdersBoard({
  orders,
  alertIds = [],
}: Readonly<{ orders: LiveOrderRow[]; alertIds?: string[] }>) {
  const router = useRouter();
  const hasActiveInitial = orders.some((o) => isOrderActive(o.status));
  const [filter, setFilter] = useState<FilterKey>(hasActiveInitial ? "active" : "all");
  const [query, setQuery] = useState("");
  const [autoSync, setAutoSync] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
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
    const active = orders.filter((o) => isOrderActive(o.status)).length;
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

  const filtered = useMemo(
    () => orders.filter((o) => matchesOrderFilter(o, filter, query)),
    [orders, filter, query],
  );

  const handleTransition = (order: LiveOrderRow, next: OrderStatus) => {
    setBusyOrderId(order.id);
    startTransition(async () => {
      const res = await updateOrderStatusAction(order.id, order.status, next);
      setFeedback({ ok: res.ok, text: res.message });
      setBusyOrderId(null);
      if (res.ok) router.refresh();
    });
  };

  const handleMarkPaid = (order: LiveOrderRow, method: "cash" | "upi" | "card") => {
    setBusyOrderId(order.id);
    startTransition(async () => {
      const res = await markOrderPaidAction(order.id, method);
      setFeedback({ ok: res.ok, text: res.message });
      setBusyOrderId(null);
      if (res.ok) router.refresh();
    });
  };

  const kpiButtons: Array<{
    key: FilterKey;
    label: string;
    value: string | number;
    tone: string;
  }> = [
    { key: "active", label: "Active Now", value: counts.active, tone: "text-primary" },
    { key: "pending", label: "New / Pending", value: counts.pending, tone: "text-amber-700" },
    { key: "unpaid", label: "Unpaid", value: counts.unpaid, tone: "text-danger" },
    {
      key: "all",
      label: "Order Value",
      value: formatINR(counts.revenue).replace(".00", ""),
      tone: "text-success",
    },
  ];

  return (
    <div className="space-y-4">
      <IncomingOrderToast banner={bell.banner} onDismiss={bell.dismissBanner} />

      {/* Clickable KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpiButtons.map((card) => {
          const selected = filter === card.key && card.key !== "all";
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setFilter(card.key)}
              className={`surface-card rounded-2xl p-4 text-left transition-all hover:border-primary/40 ${
                selected ? "ring-2 ring-primary/25 border-primary/40" : ""
              }`}
            >
              <p className={`text-[11px] font-bold uppercase tracking-wider ${card.tone}`}>
                {card.label}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
                {card.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Unified Toolbar */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4">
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
                    ? "bg-primary text-white shadow-2xs"
                    : "bg-background text-muted hover:bg-surface-subtle hover:text-foreground"
                }`}
              >
                {tab.label}
                <span className={`tabular-nums text-[11px] ${active ? "text-white/85" : "text-muted/80"}`}>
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
              placeholder="Search table, order #, dish..."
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
            <span className={`h-1.5 w-1.5 rounded-full ${autoSync ? "bg-primary animate-pulse" : "bg-muted/50"}`} />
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
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </output>
      )}

      {filtered.length === 0 ? (
        <div className="surface-panel rounded-2xl p-10 text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-foreground">
            {orders.length === 0 ? "No orders yet" : "No matching orders"}
          </h2>
          <p className="mx-auto max-w-md text-sm text-muted">
            {orders.length === 0
              ? "Once a guest scans a table or room QR code and submits an order, it appears here automatically with a 5-second bell ring."
              : "Try switching filter tabs or clearing your search query."}
          </p>
          {filter !== "all" && orders.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="btn-secondary !h-9 !px-4 !text-xs"
              >
                View all {orders.length} orders
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-3.5 xl:grid-cols-2">
          {filtered.map((order) => (
            <OrderTicketCard
              key={order.id}
              order={order}
              busy={updating && busyOrderId === order.id}
              onTransition={handleTransition}
              onMarkPaid={handleMarkPaid}
            />
          ))}
        </div>
      )}
    </div>
  );
}
