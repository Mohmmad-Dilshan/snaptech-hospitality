"use client";

import { useActionState, useTransition } from "react";
import { formatINR } from "@/lib/money";
import {
  createMenuItemAction,
  toggleMenuItemAvailabilityAction,
  type ActionResult,
} from "@/modules/menu/actions";

export interface LiveMenuItemRow {
  id: string;
  name: string;
  categoryName: string;
  basePriceMinorUnits: number;
  dietaryType: string;
  taxRateBasisPoints: number;
  isAvailable: boolean;
}

const initialState: ActionResult | null = null;

export function MenuBuilder({ items }: { items: LiveMenuItemRow[] }) {
  const [state, formAction, pending] = useActionState(createMenuItemAction, initialState);
  const [toggling, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <form action={formAction} className="glass-panel rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Add Menu Item</h2>
          <p className="mt-1 text-xs text-muted">
            Saved directly to your Supabase outlet menu in integer paise.
          </p>
        </div>

        {state?.message && (
          <div
            role="alert"
            className={`rounded-xl border px-3.5 py-2.5 text-sm ${
              state.ok
                ? "border-success/30 bg-success/10 text-success"
                : "border-warning/40 bg-warning/10 text-foreground"
            }`}
          >
            {state.message}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label htmlFor="item-name" className="block text-sm font-medium text-foreground">
              Item name
            </label>
            <input
              id="item-name"
              name="name"
              required
              placeholder="e.g. Cappuccino"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="item-cat" className="block text-sm font-medium text-foreground">
              Category
            </label>
            <input
              id="item-cat"
              name="categoryName"
              required
              defaultValue="Beverages"
              placeholder="e.g. Beverages"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="item-price" className="block text-sm font-medium text-foreground">
              Price (₹)
            </label>
            <input
              id="item-price"
              name="priceRupees"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="180"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="item-diet" className="block text-sm font-medium text-foreground">
              Type
            </label>
            <select
              id="item-diet"
              name="dietaryType"
              defaultValue="veg"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="veg">Veg</option>
              <option value="non_veg">Non-Veg</option>
              <option value="egg">Egg</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>

          <div>
            <label htmlFor="item-gst" className="block text-sm font-medium text-foreground">
              GST (%)
            </label>
            <input
              id="item-gst"
              name="gstPercent"
              type="number"
              min="0"
              max="28"
              step="0.5"
              defaultValue="5"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/80 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
            >
              {pending ? "Saving..." : "Add to live menu"}
            </button>
          </div>
        </div>
      </form>

      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Live Menu Items ({items.length})</h2>
        </div>

        {items.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No items yet. Add your first dish or drink above.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border/70 text-xs uppercase text-muted">
                <tr>
                  <th className="py-2.5 pr-4">Item</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Price</th>
                  <th className="py-2.5 pr-4">GST</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-medium text-foreground">{item.name}</td>
                    <td className="py-3 pr-4 text-muted">{item.categoryName}</td>
                    <td className="py-3 pr-4 uppercase text-xs text-muted">{item.dietaryType}</td>
                    <td className="py-3 pr-4 font-medium text-foreground">
                      {formatINR(item.basePriceMinorUnits)}
                    </td>
                    <td className="py-3 pr-4 text-muted">{item.taxRateBasisPoints / 100}%</td>
                    <td className="py-3">
                      <button
                        type="button"
                        disabled={toggling}
                        onClick={() =>
                          startTransition(async () => {
                            await toggleMenuItemAvailabilityAction(item.id, !item.isAvailable);
                          })
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          item.isAvailable
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-danger/30 bg-danger/10 text-danger"
                        }`}
                      >
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
