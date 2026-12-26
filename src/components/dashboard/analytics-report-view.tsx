"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  ClipboardList,
  Download,
  Flame,
  IndianRupee,
  Percent,
  ReceiptText,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import { computeSalesSummary } from "@/modules/analytics/definitions";
import {
  buildOrdersCsv,
  computeTopDishes,
  filterOrdersByRange,
  type AnalyticsOrderRecord,
  type DateRangeKey,
} from "@/modules/analytics/report-helpers";

const RANGE_TABS: readonly { key: DateRangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
  { key: "all", label: "All Time" },
];

export function AnalyticsReportView({
  orders,
}: Readonly<{
  orders: AnalyticsOrderRecord[];
}>) {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [nowMs] = useState(() => Date.now());

  const scopedOrders = useMemo(
    () => filterOrdersByRange(orders, range, nowMs),
    [orders, range, nowMs],
  );

  const metrics = useMemo(() => {
    let gross = 0;
    let discounts = 0;
    let taxes = 0;
    let paidCount = 0;

    for (const row of scopedOrders) {
      gross += row.subtotalMinorUnits;
      discounts += row.discountMinorUnits;
      taxes += row.taxMinorUnits;
      if (row.paymentStatus === "paid") paidCount += 1;
    }

    const summary = computeSalesSummary({
      grossOrderValueMinorUnits: gross,
      discountsMinorUnits: discounts,
      taxesMinorUnits: taxes,
      refundsMinorUnits: 0,
    });
    const totalOrders = scopedOrders.length;
    const avgOrder = totalOrders > 0 ? Math.round(summary.netSalesMinorUnits / totalOrders) : 0;
    const paidRate = totalOrders > 0 ? Math.round((paidCount / totalOrders) * 100) : 0;

    return { summary, totalOrders, paidCount, paidRate, avgOrder };
  }, [scopedOrders]);

  const topDishes = useMemo(() => computeTopDishes(scopedOrders, 6), [scopedOrders]);
  const maxDishQty = topDishes[0]?.quantity ?? 1;

  const exportCsv = () => {
    const csv = buildOrdersCsv(scopedOrders);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `snaptech-sales-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    {
      name: "Net Sales",
      value: formatINR(metrics.summary.netSalesMinorUnits),
      detail: "After discounts",
      icon: IndianRupee,
      tone: "bg-primary-soft text-primary",
    },
    {
      name: "Total Orders",
      value: String(metrics.totalOrders),
      detail: "Excludes cancelled",
      icon: ClipboardList,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      name: "Paid Orders",
      value: `${metrics.paidCount} (${metrics.paidRate}%)`,
      detail: "Cash / UPI / Card",
      icon: BadgeCheck,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      name: "Avg Order",
      value: formatINR(metrics.avgOrder),
      detail: "Per order value",
      icon: Percent,
      tone: "bg-teal-50 text-teal-700",
    },
    {
      name: "Gross Subtotal",
      value: formatINR(metrics.summary.grossOrderValueMinorUnits),
      detail: "Before GST & off",
      icon: BarChart3,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      name: "GST Collected",
      value: formatINR(metrics.summary.taxesMinorUnits),
      detail: "Separate tax total",
      icon: ReceiptText,
      tone: "bg-amber-50 text-amber-800",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Date range filter + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRange(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                range === tab.key
                  ? "bg-primary text-white"
                  : "border border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={scopedOrders.length === 0}
          onClick={exportCsv}
          className="btn-secondary !h-9 !px-3.5 !text-xs disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* 2-col mobile / 3-col desktop KPI grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {cards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.name} className="surface-card min-w-0 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted sm:text-[11px]">
                  {kpi.name}
                </p>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-xl font-extrabold tracking-tight text-foreground tabular-nums sm:text-2xl">
                {kpi.value}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted">{kpi.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Top Selling Dishes */}
        <section className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6 lg:col-span-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Flame className="h-4 w-4 text-orange-500" />
              Top Selling Dishes
            </h2>
            <p className="text-xs text-muted">Most ordered items for the selected period.</p>
          </div>
          {topDishes.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No dish sales recorded in this period yet.
            </p>
          ) : (
            <div className="space-y-3">
              {topDishes.map((dish) => {
                const widthPct = Math.max(8, Math.round((dish.quantity / maxDishQty) * 100));
                return (
                  <div key={dish.itemName} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-bold text-foreground">{dish.itemName}</span>
                      <span className="shrink-0 font-semibold text-muted tabular-nums">
                        {dish.quantity} sold · {formatINR(dish.revenueMinorUnits)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full bg-orange-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Revenue Breakdown */}
        <section className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6 lg:col-span-6">
          <div>
            <h2 className="text-base font-bold text-foreground">Revenue Breakdown</h2>
            <p className="text-xs text-muted">Live totals from your non-cancelled orders.</p>
          </div>
          {metrics.totalOrders === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              Orders will appear here automatically once guests start ordering.
            </p>
          ) : (
            <div className="space-y-3">
              {[
                { label: "Net Sales", amount: metrics.summary.netSalesMinorUnits, color: "bg-primary" },
                { label: "GST Collected", amount: metrics.summary.taxesMinorUnits, color: "bg-amber-500" },
                { label: "Discounts Given", amount: metrics.summary.discountsMinorUnits, color: "bg-slate-400" },
              ].map((bar) => {
                const denom = Math.max(
                  1,
                  metrics.summary.grossOrderValueMinorUnits + metrics.summary.taxesMinorUnits,
                );
                const pct = Math.min(100, Math.round((bar.amount / denom) * 100));
                return (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold tabular-nums">
                      <span className="text-foreground">{bar.label}</span>
                      <span className="text-muted">
                        {formatINR(bar.amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
