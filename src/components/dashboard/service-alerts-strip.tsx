"use client";

import { useState, useTransition } from "react";
import { BellRing, Check, Droplets, ReceiptText } from "lucide-react";
import { resolveServiceRequestAction } from "@/modules/orders/actions";

export interface ServiceAlertRow {
  id: string;
  sourceLabel: string;
  requestType: "waiter" | "bill" | "water";
  note: string | null;
  createdAt: string;
}

const ALERT_META: Record<
  ServiceAlertRow["requestType"],
  { label: string; icon: typeof BellRing; style: string }
> = {
  waiter: {
    label: "Call Waiter",
    icon: BellRing,
    style: "border-amber-200 bg-amber-50 text-amber-800",
  },
  bill: {
    label: "Request Bill",
    icon: ReceiptText,
    style: "border-primary/25 bg-primary-soft text-primary",
  },
  water: {
    label: "Water",
    icon: Droplets,
    style: "border-sky-200 bg-sky-50 text-sky-800",
  },
};

export function ServiceAlertsStrip({
  alerts,
}: Readonly<{
  alerts: ServiceAlertRow[];
}>) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (alerts.length === 0) return null;

  const markDone = (id: string) => {
    setUpdatingId(id);
    startTransition(async () => {
      await resolveServiceRequestAction(id);
      setUpdatingId(null);
    });
  };

  return (
    <div className="surface-panel space-y-2.5 rounded-2xl border-amber-200 bg-amber-50/40 p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-900">
          <BellRing className="h-3.5 w-3.5" />
          Guest Alerts ({alerts.length})
        </h2>
        <span className="text-[11px] font-medium text-amber-800/80">Tap Done when attended</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {alerts.map((alert) => {
          const meta = ALERT_META[alert.requestType] ?? ALERT_META.waiter;
          const Icon = meta.icon;
          return (
            <div
              key={alert.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 shadow-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.style}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-foreground">{alert.sourceLabel}</p>
                  <p className="truncate text-[11px] font-medium text-muted">{meta.label}</p>
                  {alert.note && (
                    <p className="truncate text-[11px] font-semibold text-sky-700">
                      {alert.note}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={updatingId === alert.id}
                onClick={() => markDone(alert.id)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-foreground px-2.5 text-[11px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Check className="h-3 w-3" />
                Done
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
