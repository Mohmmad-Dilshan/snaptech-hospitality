"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  RefreshCw,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { formatINR } from "@/lib/money";

export interface TrackedOrderItem {
  itemName: string;
  quantity: number;
  lineTotalMinorUnits: number;
}

export interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  subtotalMinorUnits?: number;
  taxMinorUnits?: number;
  totalMinorUnits: number;
  createdAt?: string;
  updatedAt?: string;
  tableLabel?: string;
  items?: TrackedOrderItem[];
}

const PROGRESS_STEPS = [
  { key: "pending", label: "Received", icon: Clock },
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "preparing", label: "Preparing", icon: ChefHat },
  { key: "ready", label: "Ready", icon: UtensilsCrossed },
  { key: "served", label: "Served", icon: CheckCircle2 },
] as const;

const TERMINAL_STATUSES = new Set(["served", "completed", "cancelled"]);

function getStepIndex(status: string): number {
  if (status === "completed") return PROGRESS_STEPS.length - 1;
  const idx = PROGRESS_STEPS.findIndex((step) => step.key === status);
  return idx === -1 ? 0 : idx;
}

function getStatusHeadline(status: string): string {
  switch (status) {
    case "confirmed":
      return "Order accepted!";
    case "preparing":
      return "Chef is preparing your food";
    case "ready":
      return "Your order is ready!";
    case "served":
    case "completed":
      return "Enjoy your meal!";
    case "cancelled":
      return "Order was cancelled";
    default:
      return "Order sent to kitchen!";
  }
}

export function OrderTrackerCard({
  token,
  initialOrder,
  tableLabel,
  onOrderMore,
}: Readonly<{
  token: string;
  initialOrder: TrackedOrder;
  tableLabel?: string;
  onOrderMore: () => void;
}>) {
  const [order, setOrder] = useState<TrackedOrder>(initialOrder);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const isTerminal = TERMINAL_STATUSES.has(order.status);

  const fetchLatest = useCallback(async () => {
    setRefreshing(true);
    setLastError(null);
    try {
      const qs = new URLSearchParams({
        token,
        orderNumber: order.orderNumber,
      });
      const res = await fetch(`/api/customer/orders/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.order) {
        setLastError(data?.error?.message ?? "Could not refresh status right now.");
        return;
      }
      setOrder(data.order as TrackedOrder);
    } catch {
      setLastError("Offline — showing last known status.");
    } finally {
      setRefreshing(false);
    }
  }, [token, order.orderNumber]);

  useEffect(() => {
    if (isTerminal) return;
    const timer = setInterval(() => {
      void fetchLatest();
    }, 12000);
    return () => clearInterval(timer);
  }, [fetchLatest, isTerminal]);

  const copyOrderNo = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const currentIdx = getStepIndex(order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="surface-panel space-y-5 rounded-3xl p-6 sm:p-7">
      <div className="text-center">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            isCancelled ? "bg-danger/10 text-danger" : "bg-success/10 text-success"
          }`}
        >
          {isCancelled ? (
            <XCircle className="h-8 w-8" />
          ) : (
            <CheckCircle2 className="h-8 w-8" />
          )}
        </div>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-foreground">
          {getStatusHeadline(order.status)}
        </h2>
        <p className="mt-1 text-xs text-muted">
          {isTerminal
            ? "Thanks for ordering with us."
            : "Live status updates automatically every few seconds"}
          {tableLabel ? ` · ${tableLabel}` : ""}
        </p>
      </div>

      {/* Live 5-step progress tracker */}
      {!isCancelled && (
        <div className="grid grid-cols-5 gap-1 pt-1">
          {PROGRESS_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const done = idx <= currentIdx;
            const current = idx === currentIdx && !isTerminal;
            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                    done
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-background text-muted"
                  } ${current ? "ring-4 ring-primary/15" : ""}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span
                  className={`mt-1.5 text-[10px] font-semibold leading-tight ${
                    done ? "text-foreground" : "text-muted"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Order meta & bill summary */}
      <div className="space-y-2.5 rounded-2xl border border-border bg-background p-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">Order #</span>
          <button
            type="button"
            onClick={() => void copyOrderNo()}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground hover:text-primary"
          >
            {order.orderNumber}
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-muted" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">Payment</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
              order.paymentStatus === "paid"
                ? "bg-success/10 text-success"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {order.paymentStatus === "paid" ? "Paid" : "Pay at table / counter"}
          </span>
        </div>

        {order.items && order.items.length > 0 && (
          <ul className="space-y-1 border-t border-border pt-2.5 text-xs">
            {order.items.map((it, idx) => (
              <li key={`${it.itemName}-${idx}`} className="flex justify-between gap-2">
                <span className="truncate text-foreground">
                  {it.quantity}× {it.itemName}
                </span>
                <span className="shrink-0 font-semibold text-foreground tabular-nums">
                  {formatINR(it.lineTotalMinorUnits)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {order.subtotalMinorUnits != null && order.taxMinorUnits != null && (
          <div className="space-y-1 border-t border-border pt-2 text-xs text-muted">
            <div className="flex justify-between tabular-nums">
              <span>Item total</span>
              <span>{formatINR(order.subtotalMinorUnits)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span>GST</span>
              <span>{formatINR(order.taxMinorUnits)}</span>
            </div>
          </div>
        )}

        <div className="flex justify-between border-t border-border pt-2.5 font-bold">
          <span className="text-foreground">Total (incl. GST)</span>
          <span className="text-foreground tabular-nums">
            {formatINR(order.totalMinorUnits)}
          </span>
        </div>
      </div>

      {lastError && (
        <p className="text-center text-xs font-medium text-muted">{lastError}</p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => void fetchLatest()}
          disabled={refreshing}
          className="btn-secondary !h-10 !text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh status
        </button>
        <button
          type="button"
          onClick={onOrderMore}
          className="btn-primary !h-10 !text-xs"
        >
          Order more items
        </button>
      </div>
    </div>
  );
}
