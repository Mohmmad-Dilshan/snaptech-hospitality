"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Image as ImageIcon, Minus, Plus, Search, ShoppingBag } from "lucide-react";
import { formatINR } from "@/lib/money";

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  basePriceMinorUnits: number;
  dietaryType: string;
  imageUrl: string | null;
}

interface CustomerMenuCartProps {
  token: string;
  items: PublicMenuItem[];
}

interface PlacedOrderConfirmation {
  orderNumber: string;
  totalMinorUnits: number;
  status: string;
}

export function CustomerMenuCart({ token, items }: CustomerMenuCartProps) {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<PlacedOrderConfirmation | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.categoryName.toLowerCase().includes(q),
    );
  }, [items, search]);

  const { totalCount, subtotalMinorUnits } = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (const item of items) {
      const qty = cart[item.id] ?? 0;
      if (qty > 0) {
        count += qty;
        sum += item.basePriceMinorUnits * qty;
      }
    }
    return { totalCount: count, subtotalMinorUnits: sum };
  }, [items, cart]);

  const changeQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const placeOrder = async () => {
    setError(null);
    setPlacing(true);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? `ord_${crypto.randomUUID().replace(/-/g, "")}`
          : `ord_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

      const payload = {
        token,
        idempotencyKey,
        notes: notes.trim() || undefined,
        items: Object.entries(cart).map(([menuItemId, quantity]) => ({
          menuItemId,
          quantity,
        })),
      };

      const res = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not place your order.");
        return;
      }
      setConfirmation(data.order as PlacedOrderConfirmation);
      setCart({});
      setNotes("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  if (confirmation) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-semibold text-foreground">Order received!</h2>
        <p className="text-sm text-muted">
          Your order has been sent straight to the restaurant &amp; kitchen dashboard.
        </p>
        <div className="mx-auto max-w-xs rounded-2xl border border-border/70 bg-white/80 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Order #</span>
            <span className="font-semibold text-foreground">{confirmation.orderNumber}</span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span className="text-muted">Status</span>
            <span className="font-semibold capitalize text-primary">{confirmation.status}</span>
          </div>
          <div className="mt-1.5 flex justify-between border-t border-border/60 pt-2">
            <span className="text-muted">Total (incl. GST)</span>
            <span className="font-semibold text-foreground">
              {formatINR(confirmation.totalMinorUnits)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirmation(null)}
          className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Order more items
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-32">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search dishes or drinks..."
          className="w-full rounded-2xl border border-border bg-white/85 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary"
        />
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted">
          No matching menu items found.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="glass-card flex items-center gap-4 rounded-2xl p-3.5"
              >
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black/[0.04]">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted/60" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        item.dietaryType === "non_veg" ? "bg-danger" : "bg-success"
                      }`}
                    />
                    <h3 className="truncate text-sm font-semibold text-foreground">{item.name}</h3>
                  </div>
                  <p className="text-[11px] text-muted">{item.categoryName}</p>
                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{item.description}</p>
                  )}
                  <p className="mt-1.5 text-sm font-semibold text-foreground">
                    {formatINR(item.basePriceMinorUnits)}
                  </p>
                </div>

                <div className="shrink-0">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => changeQty(item.id, 1)}
                      className="rounded-full border border-primary/25 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                    >
                      Add
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-full bg-primary px-2 py-1 text-white">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        onClick={() => changeQty(item.id, -1)}
                        className="p-0.5"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-4 text-center text-xs font-semibold">{qty}</span>
                      <button
                        type="button"
                        aria-label={`Add one ${item.name}`}
                        onClick={() => changeQty(item.id, 1)}
                        className="p-0.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
          <div className="glass-panel mx-auto max-w-2xl rounded-3xl p-4 shadow-2xl space-y-3">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note for kitchen (e.g. less spicy, no sugar)"
              className="w-full rounded-xl border border-border bg-white/80 px-3 py-1.5 text-xs outline-none focus:border-primary"
            />
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {totalCount} {totalCount === 1 ? "item" : "items"}
                </p>
                <p className="text-base font-semibold text-foreground">
                  {formatINR(subtotalMinorUnits)}{" "}
                  <span className="text-[11px] font-normal text-muted">+ GST</span>
                </p>
              </div>
              <button
                type="button"
                disabled={placing}
                onClick={placeOrder}
                className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark disabled:opacity-60"
              >
                {placing ? "Placing..." : "Place order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
