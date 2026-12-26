"use client";

import { useTransition } from "react";
import type { OrderStatus } from "@/config/app";
import { formatINR } from "@/lib/money";
import { ALLOWED_ORDER_TRANSITIONS } from "@/modules/orders/lifecycle";
import {
  markOrderPaidAction,
  updateOrderStatusAction,
} from "@/modules/orders/actions";

export interface LiveOrderRow {
  id: string;
  orderNumber: string;
  orderSource: string;
  status: OrderStatus;
  paymentStatus: string;
  totalMinorUnits: number;
  customerNotes: string | null;
  createdAt: string;
}

export function LiveOrdersBoard({ orders }: { orders: LiveOrderRow[] }) {
  const [updating, startTransition] = useTransition();

  if (orders.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center">
        <h2 className="text-base font-semibold text-foreground">No orders yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Once a customer scans a table QR code and places an order, it will appear right here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const nextStatuses = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
        return (
          <div
            key={order.id}
            className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-semibold text-foreground">{order.orderNumber}</h3>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-primary">
                  {order.status}
                </span>
                <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted">
                  {order.orderSource.replace("_", " ")}
                </span>
              </div>
              {order.customerNotes && (
                <p className="mt-1 text-xs text-muted">{order.customerNotes}</p>
              )}
              <p className="mt-1 text-xs text-muted">
                Payment: <strong className="capitalize">{order.paymentStatus}</strong> · Total:{" "}
                <strong className="text-foreground">{formatINR(order.totalMinorUnits)}</strong>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {order.paymentStatus !== "paid" && order.status !== "cancelled" && (
                <>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() =>
                      startTransition(async () => {
                        await markOrderPaidAction(order.id, "cash");
                      })
                    }
                    className="rounded-full border border-success/30 bg-success/10 px-3.5 py-1.5 text-xs font-semibold text-success hover:bg-success/20 disabled:opacity-50"
                  >
                    Paid (Cash)
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() =>
                      startTransition(async () => {
                        await markOrderPaidAction(order.id, "upi");
                      })
                    }
                    className="rounded-full border border-success/30 bg-success/10 px-3.5 py-1.5 text-xs font-semibold text-success hover:bg-success/20 disabled:opacity-50"
                  >
                    Paid (UPI)
                  </button>
                </>
              )}
              {nextStatuses.map((next) => (
                <button
                  key={next}
                  type="button"
                  disabled={updating}
                  onClick={() =>
                    startTransition(async () => {
                      await updateOrderStatusAction(order.id, order.status, next);
                    })
                  }
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors disabled:opacity-50 ${
                    next === "cancelled"
                      ? "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20"
                      : "bg-primary text-white hover:bg-primary-dark"
                  }`}
                >
                  Mark {next}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
