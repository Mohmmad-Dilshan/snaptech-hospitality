"use client";

import { useActionState, useMemo, useRef, useState, useTransition } from "react";
import {
  Clock,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import {
  DietaryMark,
  MenuItemFormFields,
  SUGGESTED_CATEGORIES,
} from "@/components/dashboard/menu-item-form-fields";
import { computeDiscountInfo } from "@/modules/menu/offers";
import {
  createMenuItemAction,
  deleteMenuItemAction,
  toggleMenuItemAvailabilityAction,
  updateMenuItemAction,
  type ActionResult,
} from "@/modules/menu/actions";

export interface LiveMenuItemRow {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  basePriceMinorUnits: number;
  compareAtPriceMinorUnits: number | null;
  dietaryType: string;
  taxRateBasisPoints: number;
  prepTimeMinutes: number;
  badgeLabel: string | null;
  isFeatured: boolean;
  imageUrl: string | null;
  isAvailable: boolean;
}

const initialState: ActionResult | null = null;

function getSubmitLabel(photoBusy: boolean, pending: boolean, idleLabel: string): string {
  if (photoBusy) return "Uploading photo...";
  if (pending) return "Saving...";
  return idleLabel;
}

type StatusFilter = "all" | "offers" | "featured" | "sold_out";

const STATUS_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "offers", label: "On Offer" },
  { key: "featured", label: "Specials" },
  { key: "sold_out", label: "Sold out" },
];

export function MenuBuilder({ items }: Readonly<{ items: LiveMenuItemRow[] }>) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [toggling, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [editPhotoBusy, setEditPhotoBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editingItem, setEditingItem] = useState<LiveMenuItemRow | null>(null);
  const [editMessage, setEditMessage] = useState<ActionResult | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await createMenuItemAction(prev, formData);
      if (result.ok) {
        formRef.current?.reset();
        setFormKey((k) => k + 1);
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

  const counts = useMemo(() => {
    const available = items.filter((i) => i.isAvailable).length;
    const onOffer = items.filter(
      (i) => computeDiscountInfo(i.basePriceMinorUnits, i.compareAtPriceMinorUnits).hasDiscount,
    ).length;
    const featured = items.filter((i) => i.isFeatured).length;
    const soldOut = items.length - available;
    return { total: items.length, available, onOffer, featured, soldOut };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (categoryFilter !== "All" && i.categoryName !== categoryFilter) return false;
      if (
        statusFilter === "offers" &&
        !computeDiscountInfo(i.basePriceMinorUnits, i.compareAtPriceMinorUnits).hasDiscount
      ) {
        return false;
      }
      if (statusFilter === "featured" && !i.isFeatured) return false;
      if (statusFilter === "sold_out" && i.isAvailable) return false;
      if (q && !i.name.toLowerCase().includes(q) && !i.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, query, categoryFilter, statusFilter]);

  const handleEditSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    setEditMessage(null);
    try {
      const formData = new FormData(event.currentTarget);
      const res = await updateMenuItemAction(editingItem.id, formData);
      setEditMessage(res);
      if (res.ok) {
        setEditingItem(null);
      }
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Dishes</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.total}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-success">Available</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.available}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">On Offer</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.onOffer}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-danger">Sold out</p>
          <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{counts.soldOut}</p>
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
              Upload a photo, set an offer / cut price, add badges — updates QR menu immediately.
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

        <MenuItemFormFields
          key={formKey}
          idPrefix="add"
          categorySuggestions={categorySuggestions}
          onPhotoBusyChange={setPhotoBusy}
        />

        <button
          type="submit"
          disabled={pending || photoBusy}
          className="btn-primary h-11 w-full sm:w-auto sm:px-6"
        >
          {(pending || photoBusy) && <Loader2 className="h-4 w-4 animate-spin" />}
          {!pending && !photoBusy && <Plus className="h-4 w-4" />}
          {getSubmitLabel(photoBusy, pending, "Add to live menu")}
        </button>
      </form>

      {/* Catalog List */}
      <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "bg-background text-muted hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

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
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? "bg-foreground text-white"
                    : "border border-border bg-surface text-muted hover:text-foreground"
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
                : "Try clearing your search or switching filters."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2">
            {filtered.map((item) => {
              const discount = computeDiscountInfo(
                item.basePriceMinorUnits,
                item.compareAtPriceMinorUnits,
              );
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3.5 rounded-2xl border border-border bg-background/40 p-3.5 transition-colors hover:border-border-strong hover:bg-surface"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted/50">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                    )}
                    {discount.hasDiscount && (
                      <span className="absolute left-1 top-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        {discount.discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DietaryMark type={item.dietaryType} />
                      <h3 className="truncate text-sm font-bold text-foreground">{item.name}</h3>
                      {item.isFeatured && (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Featured" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span>{item.categoryName}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {item.prepTimeMinutes}m
                      </span>
                      {item.badgeLabel && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Tag className="h-2.5 w-2.5" />
                          {item.badgeLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                      <span className="text-sm font-extrabold text-foreground">
                        {formatINR(item.basePriceMinorUnits).replace(".00", "")}
                      </span>
                      {discount.hasDiscount && item.compareAtPriceMinorUnits != null && (
                        <span className="text-xs text-muted line-through">
                          {formatINR(item.compareAtPriceMinorUnits).replace(".00", "")}
                        </span>
                      )}
                      <span className="text-[11px] text-muted">
                        GST {item.taxRateBasisPoints / 100}%
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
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
                        aria-label={`Edit ${item.name}`}
                        onClick={() => {
                          setEditMessage(null);
                          setEditingItem(item);
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-[11px] font-semibold text-foreground hover:bg-surface-subtle transition-colors"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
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
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <dialog
          open
          aria-modal="true"
          aria-label={`Edit ${editingItem.name}`}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-center justify-center border-0 bg-black/45 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold text-foreground">Edit Dish</h2>
                <p className="text-xs text-muted">{editingItem.name}</p>
              </div>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={() => setEditingItem(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground hover:bg-surface-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editMessage && !editMessage.ok && (
              <div
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger"
              >
                {editMessage.message}
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-5">
              <MenuItemFormFields
                key={editingItem.id}
                idPrefix="edit"
                categorySuggestions={categorySuggestions}
                onPhotoBusyChange={setEditPhotoBusy}
                defaults={{
                  name: editingItem.name,
                  categoryName: editingItem.categoryName,
                  priceRupees: String(editingItem.basePriceMinorUnits / 100),
                  compareAtPriceRupees:
                    editingItem.compareAtPriceMinorUnits != null
                      ? String(editingItem.compareAtPriceMinorUnits / 100)
                      : "",
                  dietaryType: editingItem.dietaryType,
                  gstPercent: String(editingItem.taxRateBasisPoints / 100),
                  prepTimeMinutes: String(editingItem.prepTimeMinutes),
                  badgeLabel: editingItem.badgeLabel ?? "",
                  isFeatured: editingItem.isFeatured,
                  description: editingItem.description ?? "",
                  imageUrl: editingItem.imageUrl,
                }}
              />

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || editPhotoBusy}
                  className="btn-primary"
                >
                  {(savingEdit || editPhotoBusy) && <Loader2 className="h-4 w-4 animate-spin" />}
                  {getSubmitLabel(editPhotoBusy, savingEdit, "Save changes")}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}
