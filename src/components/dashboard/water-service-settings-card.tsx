"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Droplets, Loader2 } from "lucide-react";
import { saveWaterServiceSettingsAction } from "@/modules/crm/actions";
import type {
  WaterServiceConfig,
  WaterServiceMode,
} from "@/modules/orders/water-service";

const MODE_OPTIONS: readonly {
  value: WaterServiceMode;
  title: string;
  desc: string;
}[] = [
  {
    value: "free_only",
    title: "Free Only",
    desc: "1-tap free RO / glass water alert",
  },
  {
    value: "both",
    title: "Free + Paid Bottle",
    desc: "Guest picks Free RO or Bottle",
  },
  {
    value: "paid_only",
    title: "Paid Bottle Only",
    desc: "Shows bottle price before alert",
  },
];

export function WaterServiceSettingsCard({
  initialConfig,
  migrationReady,
  canEdit,
}: Readonly<{
  initialConfig: WaterServiceConfig;
  migrationReady: boolean;
  canEdit: boolean;
}>) {
  const [mode, setMode] = useState<WaterServiceMode>(initialConfig.mode);
  const [bottleLabel, setBottleLabel] = useState(initialConfig.bottleLabel);
  const [priceRupees, setPriceRupees] = useState(
    initialConfig.bottlePriceMinorUnits > 0
      ? String(initialConfig.bottlePriceMinorUnits / 100)
      : "0",
  );
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const showBottleFields = mode !== "free_only";

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    const parsedPrice = Number(priceRupees);
    startTransition(async () => {
      const res = await saveWaterServiceSettingsAction({
        mode,
        bottleLabel,
        bottlePriceRupees: Number.isFinite(parsedPrice) ? parsedPrice : 0,
      });
      setFeedback({ ok: res.ok, text: res.message });
    });
  };

  return (
    <section className="surface-panel space-y-4 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">
              Water Button Policy
            </h2>
            <p className="text-xs text-muted">
              Prevent billing confusion by telling guests whether water is free or paid before staff brings it.
            </p>
          </div>
        </div>
      </div>

      {!migrationReady && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          Using safe default (<strong>Free + Paid Bottle</strong>). Run{" "}
          <code className="font-mono text-[11px]">0019_water_service_settings.sql</code>{" "}
          in Supabase SQL Editor to customize and save your bottle price.
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-2.5 sm:grid-cols-3">
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={!canEdit}
                onClick={() => setMode(opt.value)}
                className={`rounded-xl border px-3.5 py-3 text-left transition-colors disabled:opacity-60 ${
                  active
                    ? "border-primary bg-primary-soft/70 text-foreground"
                    : "border-border bg-background/60 text-foreground hover:border-primary/40"
                }`}
              >
                <p className="text-xs font-bold">{opt.title}</p>
                <p className="mt-0.5 text-[11px] text-muted">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {showBottleFields && (
          <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-2">
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Bottle Name</span>
              <input
                value={bottleLabel}
                onChange={(e) => setBottleLabel(e.target.value)}
                disabled={!canEdit}
                maxLength={50}
                placeholder="e.g. Bisleri 1L / Packaged Water"
                className="input-field bg-surface !py-2 !text-xs text-foreground"
              />
            </label>
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Bottle Price (₹) — 0 = Confirm at table</span>
              <input
                type="number"
                min={0}
                max={1000}
                step="1"
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                disabled={!canEdit}
                placeholder="e.g. 20"
                className="input-field bg-surface !py-2 !text-xs text-foreground"
              />
              <span className="block text-[10px] font-normal text-muted">
                Tip: If you add a Water Bottle item in Menu Builder, guests can also add it directly to their cart &amp; GST bill.
              </span>
            </label>
          </div>
        )}

        {feedback && (
          <p
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              feedback.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {feedback.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
            <span>{feedback.text}</span>
          </p>
        )}

        {canEdit && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="btn-primary !h-9 !px-4 !text-xs"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Water Policy</span>
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
