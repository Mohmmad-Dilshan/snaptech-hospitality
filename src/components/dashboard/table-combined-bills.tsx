"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  ReceiptText,
  Users,
  Wallet,
} from "lucide-react";
import { AppModal } from "@/components/shared/app-modal";
import { formatINR } from "@/lib/money";
import { markTableOrdersPaidAction } from "@/modules/orders/actions";
import type { TableBillGroup } from "@/modules/orders/security";

export function TableCombinedBills({
  initialGroups,
}: Readonly<{
  initialGroups: TableBillGroup[];
}>) {
  const router = useRouter();
  const [selected, setSelected] = useState<TableBillGroup | null>(null);
  const [busy, startTransition] = useTransition();
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const settleGroup = (group: TableBillGroup, method: "cash" | "upi" | "card") => {
    setToast(null);
    startTransition(async () => {
      const res = await markTableOrdersPaidAction(group.orderIds, method);
      setToast({ ok: res.ok, text: res.message });
      if (res.ok) {
        setSelected(null);
        router.refresh();
      }
    });
  };

  let modalSubtitle: string | undefined;
  if (selected) {
    const noun = selected.orderCount === 1 ? "order" : "orders";
    modalSubtitle = `${selected.orderCount} unpaid ${noun} combined`;
  }

  return (
    <section className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Open Table Bills ({initialGroups.length})
            </h2>
            <p className="text-xs text-muted">
              Combines separate orders from 2–3 friends at the same table into one bill.
            </p>
          </div>
        </div>
      </div>

      {toast && (
        <output
          className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            toast.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {toast.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
          <span>{toast.text}</span>
        </output>
      )}

      {initialGroups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted">
          All table bills are settled — no unpaid orders open right now.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {initialGroups.map((group) => (
            <button
              key={group.key}
              type="button"
              onClick={() => setSelected(group)}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/60 p-4 text-left transition-colors hover:border-primary/40 hover:bg-surface"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-foreground">
                    {group.tableLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted">
                    {group.orderCount} unpaid {group.orderCount === 1 ? "order" : "orders"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                  Unpaid
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-border/70 pt-2.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
                  <ReceiptText className="h-3.5 w-3.5" />
                  View &amp; Settle
                </span>
                <span className="text-base font-extrabold text-foreground tabular-nums">
                  {formatINR(group.totalMinorUnits).replace(".00", "")}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <AppModal
        open={Boolean(selected)}
        title={selected ? `${selected.tableLabel} — Combined Bill` : ""}
        subtitle={modalSubtitle}
        onClose={() => setSelected(null)}
        maxWidth="md"
      >
        {selected && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {selected.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-xl border border-border bg-background/60 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-foreground">
                      {ord.orderNumber}
                      {ord.guestName ? ` · ${ord.guestName}` : ""}
                    </span>
                    <span className="font-extrabold text-foreground tabular-nums">
                      {formatINR(ord.totalMinorUnits).replace(".00", "")}
                    </span>
                  </div>
                  {ord.items.length > 0 && (
                    <ul className="space-y-0.5 text-[11px] text-muted">
                      {ord.items.map((it, i) => (
                        <li key={`${ord.id}-${i}`} className="flex justify-between gap-2">
                          <span>
                            {it.quantity}× {it.itemName}
                          </span>
                          <span className="tabular-nums">
                            {formatINR(it.lineTotalMinorUnits).replace(".00", "")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-primary/20 bg-primary-soft/60 px-4 py-3 text-xs space-y-1">
              <div className="flex justify-between text-muted tabular-nums">
                <span>Included GST</span>
                <span>{formatINR(selected.taxMinorUnits)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-foreground tabular-nums">
                <span>Combined Total</span>
                <span>{formatINR(selected.totalMinorUnits)}</span>
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Mark All {selected.orderCount} Orders Paid Via
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["cash", "upi", "card"] as const).map((method) => {
                  const Icon = method === "card" ? CreditCard : Wallet;
                  return (
                    <button
                      key={method}
                      type="button"
                      disabled={busy}
                      onClick={() => settleGroup(selected, method)}
                      className="btn-primary !h-10 !px-2 !text-xs uppercase disabled:opacity-60"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Icon className="h-3.5 w-3.5" />
                      )}
                      <span>{method}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </AppModal>
    </section>
  );
}
