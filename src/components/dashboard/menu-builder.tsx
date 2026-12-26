"use client";

import { useActionState, useTransition } from "react";
import { Image as ImageIcon, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/money";
import {
  createMenuItemAction,
  deleteMenuItemAction,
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
  imageUrl: string | null;
  isAvailable: boolean;
}

const initialState: ActionResult | null = null;

export function MenuBuilder({ items }: { items: LiveMenuItemRow[] }) {
  const [state, formAction, pending] = useActionState(createMenuItemAction, initialState);
  const [toggling, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <form action={formAction} className="glass-panel rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Add Menu Item</h2>
          <p className="mt-1 text-xs text-muted">
            Add item details, GST rate, and an optional photo URL for the customer QR menu.
          </p>
        </div>

        {state?.message && (
          <div
            role="alert"
            className={`rounded-2xl border px-4 py-2.5 text-sm ${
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
            <label htmlFor="item-name" className="block text-xs font-semibold text-foreground">
              Item name
            </label>
            <input
              id="item-name"
              name="name"
              required
              placeholder="e.g. Cappuccino"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="item-cat" className="block text-xs font-semibold text-foreground">
              Category
            </label>
            <input
              id="item-cat"
              name="categoryName"
              required
              defaultValue="Beverages"
              placeholder="e.g. Beverages"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="item-price" className="block text-xs font-semibold text-foreground">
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
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="item-img" className="block text-xs font-semibold text-foreground">
              Photo URL <span className="font-normal text-muted">(optional, https://)</span>
            </label>
            <input
              id="item-img"
              name="imageUrl"
              type="url"
              placeholder="https://images.unsplash.com/..."
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="item-diet" className="block text-xs font-semibold text-foreground">
              Type
            </label>
            <select
              id="item-diet"
              name="dietaryType"
              defaultValue="veg"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="veg">Veg</option>
              <option value="non_veg">Non-Veg</option>
              <option value="egg">Egg</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>

          <div>
            <label htmlFor="item-gst" className="block text-xs font-semibold text-foreground">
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
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="item-desc" className="block text-xs font-semibold text-foreground">
              Short description <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="item-desc"
              name="description"
              placeholder="Rich espresso with velvety steamed milk"
              className="mt-1.5 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
        >
          {pending ? "Saving..." : "Add to live menu"}
        </button>
      </form>

      <div className="glass-panel rounded-3xl p-6">
        <h2 className="text-base font-semibold text-foreground">
          Live Menu Items ({items.length})
        </h2>

        {items.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No items yet. Add your first dish or drink above.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-2xl border border-border/70 bg-white/80 p-3.5"
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black/[0.04]">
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
                  <p className="mt-0.5 text-xs text-muted">
                    {item.categoryName} · {formatINR(item.basePriceMinorUnits)} · GST{" "}
                    {item.taxRateBasisPoints / 100}%
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={toggling}
                      onClick={() =>
                        startTransition(async () => {
                          await toggleMenuItemAvailabilityAction(item.id, !item.isAvailable);
                        })
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.isAvailable
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-danger/30 bg-danger/10 text-danger"
                      }`}
                    >
                      {item.isAvailable ? "Available" : "Unavailable"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      disabled={toggling}
                      onClick={() =>
                        startTransition(async () => {
                          await deleteMenuItemAction(item.id);
                        })
                      }
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-white/70 text-muted hover:border-danger/40 hover:text-danger transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
