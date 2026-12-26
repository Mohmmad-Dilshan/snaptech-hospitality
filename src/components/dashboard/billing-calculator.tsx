"use client";

import { useMemo, useState } from "react";
import { Calculator, Check, Copy, Minus, Plus } from "lucide-react";
import { formatINR, rupeesToPaise } from "@/lib/money";
import {
  calculateBillTotals,
  splitBillEvenly,
} from "@/modules/billing/calculator";

const AMOUNT_PRESETS = [500, 1000, 2500, 5000] as const;
const GST_PRESETS = [0, 5, 12, 18] as const;
const SERVICE_PRESETS = [0, 5, 10] as const;

export function BillingCalculator() {
  const [subtotalRupees, setSubtotalRupees] = useState("1000");
  const [discountRupees, setDiscountRupees] = useState("100");
  const [gstPercent, setGstPercent] = useState("5");
  const [serviceChargePercent, setServiceChargePercent] = useState("0");
  const [splitWays, setSplitWays] = useState(3);
  const [copied, setCopied] = useState(false);

  const calculation = useMemo(() => {
    const subtotal = Math.max(0, Number(subtotalRupees) || 0);
    const discount = Math.max(0, Number(discountRupees) || 0);
    const gstBps = Math.round(Math.max(0, Number(gstPercent) || 0) * 100);
    const serviceBps = Math.round(Math.max(0, Number(serviceChargePercent) || 0) * 100);
    const ways = Math.max(1, Math.min(20, Math.floor(splitWays) || 1));

    const totals = calculateBillTotals({
      subtotalMinorUnits: rupeesToPaise(subtotal),
      discountMinorUnits: rupeesToPaise(discount),
      taxRateBasisPoints: gstBps,
      serviceChargeBasisPoints: serviceBps,
    });
    const shares = splitBillEvenly(totals.totalMinorUnits, ways);

    return { totals, shares, ways };
  }, [subtotalRupees, discountRupees, gstPercent, serviceChargePercent, splitWays]);

  const copySummary = async () => {
    const { totals, shares, ways } = calculation;
    const lines = [
      `Bill Summary`,
      `Subtotal: ${formatINR(totals.subtotalMinorUnits)}`,
      `Discount: -${formatINR(totals.discountMinorUnits)}`,
      `Service Charge (${serviceChargePercent}%): ${formatINR(totals.serviceChargeMinorUnits)}`,
      `GST (${gstPercent}%): ${formatINR(totals.taxMinorUnits)}`,
      `Grand Total: ${formatINR(totals.totalMinorUnits)}`,
      ways > 1 ? `Split (${ways} guests): ${shares.map((s) => formatINR(s)).join(" / ")}` : "",
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="surface-panel rounded-2xl p-5 sm:p-6 lg:col-span-7 space-y-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Calculator className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">GST &amp; Split Bill Calculator</h2>
            <p className="text-xs text-muted">
              Quickly calculate exact paise-safe bills and share them with guests.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bill-sub" className="block text-xs font-semibold text-foreground">
              Subtotal (₹)
            </label>
            <input
              id="bill-sub"
              type="number"
              min="0"
              step="0.01"
              value={subtotalRupees}
              onChange={(e) => setSubtotalRupees(e.target.value)}
              className="input-field mt-1.5 tabular-nums font-semibold"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {AMOUNT_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSubtotalRupees(String(amt))}
                  className="rounded-lg border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-muted hover:text-foreground tabular-nums"
                >
                  ₹{amt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="bill-disc" className="block text-xs font-semibold text-foreground">
              Discount (₹)
            </label>
            <input
              id="bill-disc"
              type="number"
              min="0"
              step="0.01"
              value={discountRupees}
              onChange={(e) => setDiscountRupees(e.target.value)}
              className="input-field mt-1.5 tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="bill-gst" className="block text-xs font-semibold text-foreground">
              GST (%)
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="flex gap-1">
                {GST_PRESETS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setGstPercent(String(rate))}
                    className={`h-10 rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                      Number(gstPercent) === rate
                        ? "border-foreground bg-foreground text-white"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
              <input
                id="bill-gst"
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={gstPercent}
                onChange={(e) => setGstPercent(e.target.value)}
                className="input-field !h-10 min-w-0 flex-1 text-center tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bill-sc" className="block text-xs font-semibold text-foreground">
              Service charge (%)
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="flex gap-1">
                {SERVICE_PRESETS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setServiceChargePercent(String(rate))}
                    className={`h-10 rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                      Number(serviceChargePercent) === rate
                        ? "border-foreground bg-foreground text-white"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
              <input
                id="bill-sc"
                type="number"
                min="0"
                max="20"
                step="0.5"
                value={serviceChargePercent}
                onChange={(e) => setServiceChargePercent(e.target.value)}
                className="input-field !h-10 min-w-0 flex-1 text-center tabular-nums"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <span className="block text-xs font-semibold text-foreground">
              Split evenly across guests
            </span>
            <div className="mt-1.5 inline-flex items-center gap-3 rounded-xl border border-border bg-background px-3 py-1.5">
              <button
                type="button"
                aria-label="Decrease guests"
                onClick={() => setSplitWays((n) => Math.max(1, n - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-subtle"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-16 text-center text-sm font-bold text-foreground tabular-nums">
                {calculation.ways} {calculation.ways === 1 ? "guest" : "guests"}
              </span>
              <button
                type="button"
                aria-label="Increase guests"
                onClick={() => setSplitWays((n) => Math.min(20, n + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-subtle"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="surface-panel rounded-2xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
            Exact Breakdown (Paise-Safe)
          </h3>
          <dl className="space-y-3 text-sm tabular-nums">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold text-foreground">
                {formatINR(calculation.totals.subtotalMinorUnits)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Discount</dt>
              <dd className="font-semibold text-success">
                -{formatINR(calculation.totals.discountMinorUnits)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Taxable amount</dt>
              <dd className="font-semibold text-foreground">
                {formatINR(calculation.totals.taxableMinorUnits)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Service charge</dt>
              <dd className="font-semibold text-foreground">
                {formatINR(calculation.totals.serviceChargeMinorUnits)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">GST</dt>
              <dd className="font-semibold text-foreground">
                {formatINR(calculation.totals.taxMinorUnits)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3.5 text-base font-extrabold">
              <dt className="text-foreground">Grand Total</dt>
              <dd className="text-primary">
                {formatINR(calculation.totals.totalMinorUnits)}
              </dd>
            </div>
          </dl>

          <div className="border-t border-border pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Split ({calculation.ways} {calculation.ways === 1 ? "guest" : "guests"})
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {calculation.shares.map((share, i) => (
                <span
                  key={`guest-${i + 1}`}
                  className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground tabular-nums"
                >
                  G{i + 1}: {formatINR(share)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <button type="button" onClick={copySummary} className="btn-dark w-full !py-2.5 !text-xs">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied for WhatsApp!" : "Copy Bill Summary"}
        </button>
      </div>
    </div>
  );
}
