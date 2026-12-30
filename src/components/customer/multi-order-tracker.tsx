"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ReceiptText } from "lucide-react";
import { formatINR } from "@/lib/money";
import { CUSTOMER_COPY, type CustomerLang } from "@/lib/i18n/customer";
import {
  OrderTrackerCard,
  type TrackedOrder,
} from "@/components/customer/order-tracker-card";
import {
  isTerminalOrderStatus,
  summarizeTrackedOrders,
} from "@/modules/orders/tracked-orders";

function getStatusDotClass(status: string): string {
  if (status === "cancelled") return "bg-danger";
  if (status === "served" || status === "completed") return "bg-success";
  return "bg-primary animate-pulse";
}

function getShortStatusLabel(
  status: string,
  copy: (typeof CUSTOMER_COPY)[CustomerLang],
): string {
  if (status === "cancelled") return copy.statusHeadlines.cancelled;
  if (status === "completed") return copy.statusSteps.served;
  return (
    copy.statusSteps[status as keyof typeof copy.statusSteps] ??
    copy.statusSteps.pending
  );
}

export function MultiOrderTracker({
  token,
  orders,
  orderNumbers,
  tableLabel,
  venueName,
  googleReviewUrl,
  lang = "en",
  onlinePaymentsEnabled = false,
  onOrdersSynced,
  onOrderMore,
}: Readonly<{
  token: string;
  orders: readonly TrackedOrder[];
  orderNumbers: readonly string[];
  tableLabel?: string;
  venueName?: string;
  googleReviewUrl?: string | null;
  lang?: CustomerLang;
  onlinePaymentsEnabled?: boolean;
  onOrdersSynced: (nextOrders: TrackedOrder[]) => void;
  onOrderMore: () => void;
}>) {
  const copy = CUSTOMER_COPY[lang];
  const [selectedOrderNo, setSelectedOrderNo] = useState<string>(
    orders[0]?.orderNumber ?? "",
  );
  const [refreshingAll, setRefreshingAll] = useState(false);

  const summary = useMemo(() => summarizeTrackedOrders(orders), [orders]);
  const hasActiveOrders = summary.activeCount > 0;

  // Keep selection valid if orders list updates
  const activeOrder = useMemo(() => {
    return (
      orders.find((o) => o.orderNumber === selectedOrderNo) ?? orders[0] ?? null
    );
  }, [orders, selectedOrderNo]);

  const fetchAllLatest = useCallback(async () => {
    if (orderNumbers.length === 0) return;
    setRefreshingAll(true);
    try {
      const qs = new URLSearchParams({
        token,
        orderNumbers: orderNumbers.join(","),
      });
      const res = await fetch(`/api/customer/orders/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.orders)) return;
      if (data.orders.length > 0) {
        onOrdersSynced(data.orders as TrackedOrder[]);
      }
    } catch {
      // Keep showing last known state during transient network blips.
    } finally {
      setRefreshingAll(false);
    }
  }, [token, orderNumbers, onOrdersSynced]);

  useEffect(() => {
    if (!hasActiveOrders || orderNumbers.length === 0) return;
    const timer = setInterval(() => {
      void fetchAllLatest();
    }, 12000);
    return () => clearInterval(timer);
  }, [fetchAllLatest, hasActiveOrders, orderNumbers.length]);

  const handleSingleUpdated = useCallback(
    (updated: TrackedOrder) => {
      const exists = orders.some((o) => o.orderNumber === updated.orderNumber);
      const nextList = exists
        ? orders.map((o) => (o.orderNumber === updated.orderNumber ? updated : o))
        : [updated, ...orders];
      onOrdersSynced(nextList);
    },
    [orders, onOrdersSynced],
  );

  if (!activeOrder) return null;

  const showSwitcher = orders.length > 1;
  const showCombinedBill = summary.nonCancelledCount > 1;

  return (
    <div className="space-y-3">
      {showSwitcher && (
        <div className="surface-panel rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {copy.yourOrders}
              </span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-soft px-1.5 text-[11px] font-bold text-primary tabular-nums">
                {orders.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void fetchAllLatest()}
              disabled={refreshingAll}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-muted hover:border-primary/40 hover:text-primary disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${refreshingAll ? "animate-spin" : ""}`}
              />
              {copy.refreshStatus}
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {orders.map((ord, idx) => {
              // Chronological numbering: oldest = #1, newest (index 0) = #orders.length
              const seqNo = orders.length - idx;
              const isSelected = ord.orderNumber === activeOrder.orderNumber;
              const isLatest = idx === 0;
              const isActive = !isTerminalOrderStatus(ord.status);
              const pillClass = isSelected
                ? "border-primary bg-primary-soft text-foreground shadow-xs"
                : "border-border bg-background text-muted hover:border-primary/30";
              const dotClass = getStatusDotClass(ord.status);
              const statusText = getShortStatusLabel(ord.status, copy);

              return (
                <button
                  key={ord.orderNumber}
                  type="button"
                  onClick={() => setSelectedOrderNo(ord.orderNumber)}
                  className={`flex min-w-36 shrink-0 flex-col gap-1 rounded-xl border px-3 py-2 text-left transition-all ${pillClass}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-extrabold text-foreground">
                      {copy.orderSeqLabel(seqNo)}
                    </span>
                    {isLatest && (
                      <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                        {copy.latestBadge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-semibold">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{statusText}</span>
                    </span>
                    <span
                      className={`shrink-0 font-bold tabular-nums ${
                        isActive ? "text-primary" : "text-foreground"
                      }`}
                    >
                      {formatINR(ord.totalMinorUnits).replace(".00", "")}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <OrderTrackerCard
        key={activeOrder.orderNumber}
        token={token}
        initialOrder={activeOrder}
        tableLabel={tableLabel}
        venueName={venueName}
        googleReviewUrl={googleReviewUrl}
        lang={lang}
        onlinePaymentsEnabled={onlinePaymentsEnabled}
        hideAutoPoll={showSwitcher}
        onOrderUpdated={handleSingleUpdated}
        onOrderMore={onOrderMore}
      />

      {showCombinedBill && (
        <div className="surface-panel flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ReceiptText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-foreground">
                {copy.combinedTotalLabel(summary.nonCancelledCount)}
              </p>
              {summary.hasCancelled && (
                <p className="text-[10px] text-muted">{copy.cancelledExcluded}</p>
              )}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-extrabold text-foreground tabular-nums">
              {formatINR(summary.combinedTotalMinorUnits)}
            </p>
            {summary.unpaidTotalMinorUnits === 0 ? (
              <span className="inline-block rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                {copy.allPaid}
              </span>
            ) : (
              <span className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums">
                {copy.unpaidBalanceLabel(
                  formatINR(summary.unpaidTotalMinorUnits).replace(".00", ""),
                )}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
