"use client";

import { useActionState, useMemo, useRef, useState, useTransition } from "react";
import { Image as ImageIcon, Loader2, Plus, Search, Trash2, UtensilsCrossed } from "lucide-react";
import { formatINR } from "@/lib/money";
import { DishPhotoUploader } from "@/components/dashboard/dish-photo-uploader";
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

const SUGGESTED_CATEGORIES = ["Beverages", "Starters", "Mains", "Breads", "Desserts", "Snacks"];

const DIETARY_OPTIONS = [
  { value: "veg", label: "Veg" },
  { value: "non_veg", label: "Non-Veg" },
  { value: "egg", label: "Egg" },
  { value: "vegan", label: "Vegan" },
] as const;

const GST_PRESETS = [0, 5, 12, 18] as const;

function getDietaryColors(type: string): { border: string; dot: string } {
  if (type === "non_veg") return { border: "border-red-600", dot: "bg-red-600" };
  if (type === "egg") return { border: "border-amber-600", dot: "bg-amber-600" };
  return { border: "border-emerald-700", dot: "bg-emerald-700" };
}

function getSubmitLabel(photoBusy: boolean, pending: boolean): string {
  if (photoBusy) return "Uploading photo...";
  if (pending) return "Saving...";
  return "Add to live menu";
}

function DietaryMark({ type }: Readonly<{ type: string }>) {
  const { border, dot } = getDietaryColors(type);
  return (
    <span
      title={type.replace("_", " ")}
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    </span>
  );
}

export function MenuBuilder({ items }: Readonly<{ items: LiveMenuItemRow[] }>) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [toggling, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dietaryType, setDietaryType] = useState<string>("veg");
  const [gstPercent, setGstPercent] = useState<string>("5");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await createMenuItemAction(prev, formData);
      if (result.ok) {
        formRef.current?.reset();
        setDietaryType("veg");
        setGstPercent("5");
        setUploaderKey((prevKey) => prevKey + 1);
      }
      return result;
    },
    initialState,
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.categoryName))).sort((a, b) =>
      a.localeCompare(b),
    );
    return ["All", ...unique];
  }, [items]);

  const categorySuggestions = useMemo(() => {
    const merged = new Set([...SUGGESTED_CATEGORIES, ...items.map((i) => i.categoryName)]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const availableCount = useMemo(() => items.filter((i) => i.isAvailable).length, [items]);
  const unavailableCount = items.length - availableCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (categoryFilter !== "All" && i.categoryName !== categoryFilter) return false;
      if (q && !i.name.toLowerCase().includes(q) && !i.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, query, categoryFilter]);

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{items.length}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-success">Available</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{availableCount}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-danger">Sold out</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{unavailableCount}</p>
        </div>
      </div>

      {/* Add Item Form */}
      <form ref={formRef} action={formAction} className="surface-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Plus className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-foreground">Add Menu Item</h2>
            <p className="text-xs text-muted">
              Upload a dish photo, set the price, and it goes live on your QR menu instantly.
            </p>
          </div>
        </div>

        {state?.message && (
          <output
            className={`block rounded-xl border px-4 py-2.5 text-sm font-medium ${
              state.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-warning/30 bg-warning/10 text-foreground"
            }`}
          >
            {state.message}
          </output>
        )}

        {/* Real Photo Uploader */}
        <DishPhotoUploader key={uploaderKey} onBusyChange={setPhotoBusy} />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="item-name" className="block text-xs font-semibold text-foreground">
              Item name
            </label>
            <input
              id="item-name"
              name="name"
              required
              placeholder="e.g. Cappuccino or Paneer Tikka"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="item-cat" className="block text-xs font-semibold text-foreground">
              Category
            </label>
            <input
              id="item-cat"
              name="categoryName"
              list="menu-category-suggestions"
              required
              defaultValue="Beverages"
              placeholder="e.g. Beverages"
              className="input-field mt-1.5"
            />
            <datalist id="menu-category-suggestions">
              {categorySuggestions.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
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
              className="input-field mt-1.5 tabular-nums"
            />
          </div>
        </div>

        {/* Dietary Toggle Pills + GST */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-semibold text-foreground">Dietary type</span>
            <input type="hidden" name="dietaryType" value={dietaryType} />
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {DIETARY_OPTIONS.map((opt) => {
                const selected = dietaryType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDietaryType(opt.value)}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      selected
                        ? "border-primary bg-primary-soft text-primary ring-1 ring-primary/20"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    <DietaryMark type={opt.value} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="item-gst" className="block text-xs font-semibold text-foreground">
              GST (%)
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex gap-1">
                {GST_PRESETS.map((rate) => {
                  const active = Number(gstPercent) === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setGstPercent(String(rate))}
                      className={`h-10 rounded-xl border px-3 text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? "border-foreground bg-foreground text-white"
                          : "border-border bg-surface text-muted hover:text-foreground"
                      }`}
                    >
                      {rate}%
                    </button>
                  );
                })}
              </div>
              <input
                id="item-gst"
                name="gstPercent"
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={gstPercent}
                onChange={(e) => setGstPercent(e.target.value)}
                className="input-field !h-10 w-20 text-center tabular-nums"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="item-desc" className="block text-xs font-semibold text-foreground">
            Short description <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="item-desc"
            name="description"
            placeholder="Rich espresso with velvety steamed milk"
            className="input-field mt-1.5"
          />
        </div>

        <button
          type="submit"
          disabled={pending || photoBusy}
          className="btn-primary h-11 w-full sm:w-auto sm:px-6"
        >
          {(pending || photoBusy) && <Loader2 className="h-4 w-4 animate-spin" />}
          {!pending && !photoBusy && <Plus className="h-4 w-4" />}
          {getSubmitLabel(photoBusy, pending)}
        </button>
      </form>

      {/* Catalog List */}
      <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">
            Catalog ({filtered.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes or categories..."
              className="input-field !py-1.5 !pl-8 !text-xs"
            />
          </div>
        </div>

        {categories.length > 2 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? "bg-foreground text-white"
                    : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">
              {items.length === 0 ? "No menu items yet" : "No matching dishes"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {items.length === 0
                ? "Add your first dish or drink using the form above."
                : "Try clearing your search or selecting All categories."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 rounded-2xl border border-border bg-background/40 p-3.5 transition-colors hover:border-border-strong hover:bg-surface"
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-subtle">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted/50" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <DietaryMark type={item.dietaryType} />
                    <h3 className="truncate text-sm font-bold text-foreground">{item.name}</h3>
                  </div>
                  <p className="mt-0.5 text-xs text-muted tabular-nums">
                    {item.categoryName} ·{" "}
                    <strong className="text-foreground">{formatINR(item.basePriceMinorUnits)}</strong>{" "}
                    · GST {item.taxRateBasisPoints / 100}%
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
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                        item.isAvailable
                          ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                          : "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
                      }`}
                    >
                      {item.isAvailable ? "Available" : "Sold out"}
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
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-muted hover:border-danger/35 hover:text-danger transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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
