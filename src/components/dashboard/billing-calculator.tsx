"use client";

import { useMemo, useState } from "react";
import { formatINR, rupeesToPaise } from "@/lib/money";
import {
  calculateBillTotals,
  splitBillEvenly,
} from "@/modules/billing/calculator";

export function BillingCalculator() {
  const [subtotalRupees, setSubtotalRupees] = useState("1000");
  const [discountRupees, setDiscountRupees] = useState("100");
  const [gstPercent, setGstPercent] = useState("5");
  const [serviceChargePercent, setServiceChargePercent] = useState("0");
  const [splitWays, setSplitWays] = useState("3");

  const calculation = useMemo(() => {
    const subtotal = Math.max(0, Number(subtotalRupees) || 0);
    const discount = Math.max(0, Number(discountRupees) || 0);
    const gstBps = Math.round(Math.max(0, Number(gstPercent) || 0) * 100);
    const serviceBps = Math.round(Math.max(0, Number(serviceChargePercent) || 0) * 100);
    const ways = Math.max(1, Math.min(20, Math.floor(Number(splitWays) || 1)));

    const totals = calculateBillTotals({
      subtotalMinorUnits: rupeesToPaise(subtotal),
      discountMinorUnits: rupeesToPaise(discount),
      taxRateBasisPoints: gstBps,
      serviceChargeBasisPoints: serviceBps,
    });
    const shares = splitBillEvenly(totals.totalMinorUnits, ways);

    return { totals, shares, ways };
  }, [subtotalRupees, discountRupees, gstPercent, serviceChargePercent, splitWays]);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="glass-panel rounded-2xl p-6 lg:col-span-3 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Interactive GST &amp; Split Bill Utility
          </h2>
          <p className="mt-1 text-xs text-muted">
            Powered by the same integer-paise billing module used on the server (no fake invoices saved).
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bill-sub" className="block text-sm font-medium text-foreground">
              Subtotal (₹)
            </label>
            <input
              id="bill-sub"
              type="number"
              min="0"
              step="0.01"
              value={subtotalRupees}
              onChange={(e) => setSubtotalRupees(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="bill-disc" className="block text-sm font-medium text-foreground">
              Discount (₹)
            </label>
            <input
              id="bill-disc"
              type="number"
              min="0"
              step="0.01"
              value={discountRupees}
              onChange={(e) => setDiscountRupees(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="bill-gst" className="block text-sm font-medium text-foreground">
              GST (%)
            </label>
            <input
              id="bill-gst"
              type="number"
              min="0"
              max="28"
              step="0.5"
              value={gstPercent}
              onChange={(e) => setGstPercent(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="bill-sc" className="block text-sm font-medium text-foreground">
              Service charge (%)
            </label>
            <input
              id="bill-sc"
              type="number"
              min="0"
              max="20"
              step="0.5"
              value={serviceChargePercent}
              onChange={(e) => setServiceChargePercent(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bill-split" className="block text-sm font-medium text-foreground">
              Split evenly across guests
            </label>
            <input
              id="bill-split"
              type="number"
              min="1"
              max="20"
              step="1"
              value={splitWays}
              onChange={(e) => setSplitWays(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 lg:col-span-2 space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Exact Breakdown (Paise-Safe)
        </h3>
        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="font-medium text-foreground">
              {formatINR(calculation.totals.subtotalMinorUnits)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Discount</dt>
            <dd className="font-medium text-success">
              -{formatINR(calculation.totals.discountMinorUnits)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Taxable amount</dt>
            <dd className="font-medium text-foreground">
              {formatINR(calculation.totals.taxableMinorUnits)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Service charge</dt>
            <dd className="font-medium text-foreground">
              {formatINR(calculation.totals.serviceChargeMinorUnits)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">GST</dt>
            <dd className="font-medium text-foreground">
              {formatINR(calculation.totals.taxMinorUnits)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border/70 pt-3 text-base font-semibold">
            <dt className="text-foreground">Grand Total</dt>
            <dd className="text-primary">
              {formatINR(calculation.totals.totalMinorUnits)}
            </dd>
          </div>
        </dl>

        <div className="border-t border-border/70 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Split ({calculation.ways} {calculation.ways === 1 ? "guest" : "guests"})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {calculation.shares.map((share, i) => (
              <span
                key={i}
                className="rounded-lg border border-border bg-white/75 px-2.5 py-1 text-xs font-medium text-foreground"
              >
                G{i + 1}: {formatINR(share)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
