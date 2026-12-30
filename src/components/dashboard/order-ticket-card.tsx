"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  MapPin,
  Phone,
  Printer,
  ShoppingBag,
  User,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import type { OrderStatus } from "@/config/app";
import { formatINR } from "@/lib/money";
import { parseCustomerOrderNotes } from "@/modules/orders/customer-notes";
import { ALLOWED_ORDER_TRANSITIONS } from "@/modules/orders/lifecycle";
import type { LiveOrderRow } from "@/components/dashboard/live-orders-board";

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "border-primary/30 bg-primary-soft text-primary",
  confirmed: "border-sky-200 bg-sky-50 text-sky-800",
  preparing: "border-amber-200 bg-amber-50 text-amber-800",
  ready: "border-emerald-200 bg-emerald-50 text-emerald-800",
  served: "border-teal-200 bg-teal-50 text-teal-800",
  completed: "border-border bg-surface-subtle text-muted",
  cancelled: "border-red-200 bg-red-50 text-danger",
};

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: "Accept Order",
  preparing: "Start Preparing",
  ready: "Mark Ready",
  served: "Mark Served",
  completed: "Complete Order",
};

const PROGRESS_STEPS: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
];

function getStepIndex(status: OrderStatus): number {
  if (status === "served") return 3;
  return PROGRESS_STEPS.indexOf(status);
}

function formatIstAndAge(iso: string): { timeLabel: string; ageLabel: string; minutesOld: number } {
  const date = new Date(iso);
  const timeLabel = Number.isNaN(date.getTime())
    ? iso.slice(11, 16)
    : date.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

  const diffMin = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  let ageLabel = "Just now";
  if (diffMin >= 60 * 24) {
    ageLabel = `${Math.floor(diffMin / (60 * 24))}d ago`;
  } else if (diffMin >= 60) {
    ageLabel = `${Math.floor(diffMin / 60)}h ago`;
  } else if (diffMin >= 1) {
    ageLabel = `${diffMin}m ago`;
  }
  return { timeLabel, ageLabel, minutesOld: diffMin };
}

function printOrderKot(order: LiveOrderRow, tableLabel: string | null, note: string | null): void {
  const win = window.open("", "_blank", "width=380,height=640");
  if (!win) return;
  const doc = win.document;
  doc.title = order.orderNumber;

  const style = doc.createElement("style");
  style.textContent =
    "body{font-family:monospace;padding:18px;max-width:300px;margin:0 auto;color:#111}hr{border:none;border-top:1px dashed #999;margin:10px 0}table{width:100%;border-collapse:collapse;font-size:13px}.big{font-size:18px;font-weight:800}.row-total{display:flex;justify-content:space-between;font-size:15px;font-weight:800}";
  doc.head.replaceChildren(style);

  const body = doc.body;
  body.replaceChildren();

  const header = doc.createElement("div");
  header.className = "big";
  header.textContent = order.orderNumber;
  body.appendChild(header);

  const sub = doc.createElement("div");
  const sourceText = tableLabel || order.orderSource.replaceAll("_", " ");
  sub.textContent = `${sourceText} · ${formatIstAndAge(order.createdAt).timeLabel}`;
  body.appendChild(sub);
  body.appendChild(doc.createElement("hr"));

  const table = doc.createElement("table");
  for (const it of order.items ?? []) {
    const tr = doc.createElement("tr");
    const qtyTd = doc.createElement("td");
    qtyTd.style.cssText = "padding:4px 0;font-weight:700";
    qtyTd.textContent = `${it.quantity}×`;
    const nameTd = doc.createElement("td");
    nameTd.style.cssText = "padding:4px 6px";
    nameTd.textContent = it.itemName;
    const priceTd = doc.createElement("td");
    priceTd.style.cssText = "padding:4px 0;text-align:right";
    priceTd.textContent = formatINR(it.unitPriceMinorUnits * it.quantity).replace(".00", "");
    tr.append(qtyTd, nameTd, priceTd);
    table.appendChild(tr);
  }
  body.appendChild(table);
  body.appendChild(doc.createElement("hr"));

  if (note) {
    const noteP = doc.createElement("p");
    const strong = doc.createElement("strong");
    strong.textContent = "NOTE: ";
    noteP.append(strong, doc.createTextNode(note));
    body.appendChild(noteP);
    body.appendChild(doc.createElement("hr"));
  }

  const totalDiv = doc.createElement("div");
  totalDiv.className = "row-total";
  const totalLabel = doc.createElement("span");
  totalLabel.textContent = "TOTAL (incl. GST)";
  const totalValue = doc.createElement("span");
  totalValue.textContent = formatINR(order.totalMinorUnits);
  totalDiv.append(totalLabel, totalValue);
  body.appendChild(totalDiv);

  const payP = doc.createElement("p");
  payP.style.cssText = "font-size:11px;margin-top:8px";
  payP.textContent = `Payment: ${order.paymentStatus.toUpperCase()}`;
  body.appendChild(payP);

  win.focus();
  win.print();
}

export function OrderTicketCard({
  order,
  busy,
  onTransition,
  onMarkPaid,
}: Readonly<{
  order: LiveOrderRow;
  busy: boolean;
  onTransition: (order: LiveOrderRow, next: OrderStatus) => void;
  onMarkPaid: (order: LiveOrderRow, method: "cash" | "upi" | "card") => void;
}>) {
  const [copied, setCopied] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const parsed = parseCustomerOrderNotes(order.customerNotes);
  const tableLabel = order.tableLabel || parsed.sourceLabel;
  const { timeLabel, ageLabel, minutesOld } = formatIstAndAge(order.createdAt);
  const isOverduePending = order.status === "pending" && minutesOld >= 5;
  const isPaid = order.paymentStatus === "paid";
  const items = order.items ?? [];
  const nextStatuses = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
  const primaryNext = nextStatuses.find((s) => s !== "cancelled") ?? null;
  const canCancel = nextStatuses.includes("cancelled");
  const stepIdx = getStepIndex(order.status);

  const copyOrderNo = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article
      className={`surface-card flex flex-col justify-between gap-3.5 rounded-2xl p-4 sm:p-5 transition-shadow hover:shadow-md ${
        order.status === "pending"
          ? "border-primary/40 ring-2 ring-primary/20"
          : ""
      }`}
    >
      <div className="space-y-3">
        {/* Top Row: Table/Room badge + Order # + Total */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {tableLabel && (() => {
                const isTakeaway =
                  order.orderSource === "online" ||
                  tableLabel.toUpperCase().startsWith("TAKEAWAY");
                return (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold shadow-2xs ${
                      isTakeaway
                        ? "bg-amber-600 text-white"
                        : "bg-primary text-white"
                    }`}
                  >
                    {isTakeaway ? (
                      <ShoppingBag className="h-3 w-3 shrink-0" />
                    ) : (
                      <MapPin className="h-3 w-3 shrink-0" />
                    )}
                    {tableLabel}
                  </span>
                );
              })()}
              <button
                type="button"
                onClick={() => void copyOrderNo()}
                className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-foreground hover:text-primary"
                title="Copy order number"
              >
                {order.orderNumber}
                {copied ? (
                  <Check className="h-3 w-3 text-success" />
                ) : (
                  <Copy className="h-3 w-3 text-muted/60" />
                )}
              </button>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_BADGE[order.status]}`}
              >
                {order.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted">
              <span
                className={`inline-flex items-center gap-1 tabular-nums ${
                  isOverduePending ? "font-bold text-danger" : ""
                }`}
              >
                <Clock className="h-3 w-3" />
                {timeLabel} IST · {ageLabel}
              </span>
              {parsed.guestName && (
                <span className="inline-flex items-center gap-1 text-foreground/85">
                  <User className="h-3 w-3 text-muted" />
                  {parsed.guestName}
                </span>
              )}
              {parsed.guestPhone && (
                <a
                  href={`tel:${parsed.guestPhone}`}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline tabular-nums"
                >
                  <Phone className="h-3 w-3" />
                  {parsed.guestPhone}
                </a>
              )}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-lg font-extrabold leading-tight text-foreground tabular-nums">
              {formatINR(order.totalMinorUnits).replace(".00", "")}
            </p>
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                isPaid ? "bg-success/10 text-success" : "bg-amber-50 text-amber-800"
              }`}
            >
              <Wallet className="h-2.5 w-2.5" />
              {order.paymentStatus}
            </span>
          </div>
        </div>

        {/* 5-step visual progress bar */}
        {order.status !== "cancelled" && stepIdx >= 0 && (
          <div className="flex items-center gap-1" aria-label={`Order progress: ${order.status}`}>
            {PROGRESS_STEPS.map((step, i) => {
              const activeClass = order.status === "completed" ? "bg-success" : "bg-primary";
              const barClass = i <= stepIdx ? activeClass : "bg-surface-subtle";
              return (
                <div
                  key={step}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${barClass}`}
                />
              );
            })}
          </div>
        )}

        {/* Itemized dishes */}
        {items.length > 0 && (
          <ul className="divide-y divide-border/70 rounded-xl border border-border bg-background/60 px-3 py-1 text-xs">
            {items.map((it) => (
              <li
                key={`${order.id}-${it.itemName}-${it.quantity}`}
                className="flex items-center justify-between gap-2 py-2"
              >
                <span className="flex min-w-0 items-center gap-2 text-foreground">
                  <span className="inline-flex min-w-6 shrink-0 justify-center rounded-md border border-border bg-surface px-1.5 py-0.5 font-extrabold tabular-nums">
                    {it.quantity}×
                  </span>
                  <span className="truncate font-semibold">{it.itemName}</span>
                </span>
                {it.unitPriceMinorUnits > 0 && (
                  <span className="shrink-0 font-medium text-muted tabular-nums">
                    {formatINR(it.unitPriceMinorUnits * it.quantity).replace(".00", "")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        {/* Real cooking note ONLY */}
        {parsed.kitchenNote && (
          <p className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
            <UtensilsCrossed className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{parsed.kitchenNote}</span>
          </p>
        )}
      </div>

      {/* Clean Actions Footer */}
      <div className="space-y-2.5 border-t border-border/70 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {primaryNext && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onTransition(order, primaryNext)}
              className="btn-primary !h-9 flex-1 !px-4 !text-xs disabled:opacity-50"
            >
              {busy ? "Updating..." : (NEXT_LABEL[primaryNext] ?? `Mark ${primaryNext}`)}
            </button>
          )}

          <button
            type="button"
            onClick={() => printOrderKot(order, tableLabel, parsed.kitchenNote)}
            title="Print KOT / thermal bill"
            className="btn-secondary !h-9 !px-3 !text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>KOT</span>
          </button>

          {canCancel && (
            confirmCancel ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setConfirmCancel(false);
                    onTransition(order, "cancelled");
                  }}
                  className="inline-flex h-9 items-center rounded-xl bg-danger px-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="btn-secondary !h-9 !px-2.5 !text-xs"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmCancel(true)}
                className="inline-flex h-9 items-center rounded-xl border border-danger/25 bg-danger/10 px-3 text-xs font-semibold text-danger hover:bg-danger/20 disabled:opacity-50"
              >
                Cancel
              </button>
            )
          )}
        </div>

        {!isPaid && order.status !== "cancelled" && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted mr-1">
              Mark Paid:
            </span>
            {(["cash", "upi", "card"] as const).map((method) => (
              <button
                key={method}
                type="button"
                disabled={busy}
                onClick={() => onMarkPaid(order, method)}
                className="rounded-lg border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-bold uppercase text-success transition-colors hover:bg-success/20 disabled:opacity-50"
              >
                {method}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
