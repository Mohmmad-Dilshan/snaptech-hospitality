"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  adjustInventoryStockAction,
  createInventoryItemAction,
  deleteInventoryItemAction,
  type InventoryActionResult,
} from "@/modules/inventory/actions";

export interface InventoryItemRow {
  id: string;
  name: string;
  unit: string;
  quantityOnHand: number;
  reorderThreshold: number;
}

const UNIT_PRESETS = ["kg", "g", "L", "ml", "pcs", "pkt"] as const;

export function InventoryManager({
  items,
}: Readonly<{
  items: InventoryItemRow[];
}>) {
  const [unit, setUnit] = useState<string>("kg");
  const [query, setQuery] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [feedback, setFeedback] = useState<InventoryActionResult | null>(null);
  const [updating, startTransition] = useTransition();
  const [createState, createAction, creating] = useActionState(
    createInventoryItemAction,
    null,
  );

  const counts = useMemo(() => {
    const low = items.filter((i) => i.quantityOnHand <= i.reorderThreshold).length;
    return { total: items.length, low, healthy: items.length - low };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (lowStockOnly && item.quantityOnHand > item.reorderThreshold) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.unit.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, query, lowStockOnly]);

  const runAdjust = (id: string, delta: number) => {
    startTransition(async () => {
      const res = await adjustInventoryStockAction(id, delta);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted sm:text-[11px]">
            Total Items
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.total}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 sm:text-[11px]">
            Low Stock
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.low}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-3.5 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-success sm:text-[11px]">
            In Stock
          </p>
          <p className="mt-1 text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {counts.healthy}
          </p>
        </div>
      </div>

      {/* Add Stock Item Form */}
      <form
        action={createAction}
        className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6"
      >
        <div>
          <h2 className="text-base font-bold text-foreground">Add Ingredient / Supply</h2>
          <p className="text-xs text-muted">
            Track milk, coffee beans, paneer, packaging boxes, and get low-stock alerts.
          </p>
        </div>

        {createState && (
          <output
            className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              createState.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-danger/25 bg-danger/10 text-danger"
            }`}
          >
            {createState.message}
          </output>
        )}

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="inv-name" className="block text-xs font-semibold text-foreground">
              Item name
            </label>
            <input
              id="inv-name"
              name="name"
              required
              placeholder="e.g. Milk, Paneer, Paper Cups"
              className="input-field mt-1.5"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="inv-qty" className="block text-xs font-semibold text-foreground">
              Starting stock
            </label>
            <input
              id="inv-qty"
              name="quantity"
              type="number"
              min="0"
              defaultValue="10"
              className="input-field mt-1.5"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="inv-alert" className="block text-xs font-semibold text-foreground">
              Low-stock alert at
            </label>
            <input
              id="inv-alert"
              name="reorderThreshold"
              type="number"
              min="0"
              defaultValue="5"
              className="input-field mt-1.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <input type="hidden" name="unit" value={unit} />
            <span className="mr-1 text-xs font-semibold text-muted">Unit:</span>
            {UNIT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setUnit(preset)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  unit === preset
                    ? "bg-primary text-white"
                    : "border border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <button type="submit" disabled={creating} className="btn-primary !h-10 !px-5 !text-xs">
            <Plus className="h-4 w-4" />
            {creating ? "Saving..." : "Add Item"}
          </button>
        </div>
      </form>

      {/* Stock List */}
      <div className="surface-panel space-y-4 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLowStockOnly(false)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                lowStockOnly ? "bg-background text-muted" : "bg-primary text-white"
              }`}
            >
              All ({counts.total})
            </button>
            <button
              type="button"
              onClick={() => setLowStockOnly(true)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                lowStockOnly
                  ? "bg-amber-600 text-white"
                  : "bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              Low Stock ({counts.low})
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stock items..."
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        {feedback && (
          <output
            className={`block rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-danger/25 bg-danger/10 text-danger"
            }`}
          >
            {feedback.message}
          </output>
        )}

        {filtered.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Package className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">No stock items found</p>
            <p className="text-xs text-muted">
              Add your first ingredient above to start tracking quantities.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const isLow = item.quantityOnHand <= item.reorderThreshold;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-foreground">{item.name}</h3>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Alert when ≤ {item.reorderThreshold} {item.unit}
                      </p>
                    </div>
                    {isLow ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Low
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                        OK
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold text-foreground tabular-nums">
                      {item.quantityOnHand}
                    </span>
                    <span className="text-xs font-semibold text-muted">{item.unit}</span>
                  </div>

                  <div className="flex items-center gap-1.5 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      disabled={updating || item.quantityOnHand === 0}
                      onClick={() => runAdjust(item.id, -1)}
                      aria-label={`Remove 1 ${item.unit} from ${item.name}`}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-xl border border-border bg-surface text-xs font-bold text-foreground hover:bg-surface-subtle disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => runAdjust(item.id, 1)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-xl border border-primary/25 bg-primary-soft text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => runAdjust(item.id, 5)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-xl border border-primary/25 bg-primary-soft text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      aria-label={`Delete ${item.name}`}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteInventoryItemAction(item.id);
                          setFeedback(res);
                        })
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:border-danger/35 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
