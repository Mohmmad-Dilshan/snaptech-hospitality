"use client";

import { useActionState, useMemo, useRef, useState, useTransition } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  LayoutGrid,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { downloadCsv } from "@/lib/export/csv";
import { AppModal, ConfirmDeleteModal } from "@/components/shared/app-modal";
import {
  MenuItemFormFields,
  SUGGESTED_CATEGORIES,
} from "@/components/dashboard/menu-item-form-fields";
import { MenuItemCard } from "@/components/dashboard/menu-item-card";
import {
  buildOrderedCategoryNames,
  groupItemsByCategory,
} from "@/modules/menu/categories";
import { computeDiscountInfo } from "@/modules/menu/offers";
import {
  bulkSetMenuAvailabilityAction,
  createMenuItemAction,
  deleteMenuItemAction,
  duplicateMenuItemAction,
  toggleMenuItemAvailabilityAction,
  toggleMenuItemFeaturedAction,
  updateMenuItemAction,
  type ActionResult,
} from "@/modules/menu/actions";

export interface LiveMenuItemRow {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  categorySortOrder?: number;
  categoryIsActive?: boolean;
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
type DietaryFilter = "all" | "veg" | "non_veg" | "egg" | "vegan";
type SortKey = "newest" | "price_asc" | "price_desc" | "offer_desc" | "name_asc";

const STATUS_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "offers", label: "On Offer" },
  { key: "featured", label: "Specials" },
  { key: "sold_out", label: "Sold out" },
];

const DIETARY_TABS: Array<{ key: DietaryFilter; label: string }> = [
  { key: "all", label: "All Types" },
  { key: "veg", label: "Veg" },
  { key: "non_veg", label: "Non-Veg" },
  { key: "egg", label: "Egg" },
  { key: "vegan", label: "Vegan" },
];

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: "newest", label: "Default order" },
  { key: "price_asc", label: "Price: Low → High" },
  { key: "price_desc", label: "Price: High → Low" },
  { key: "offer_desc", label: "Biggest Offer %" },
  { key: "name_asc", label: "Name: A → Z" },
];

function getOfferPercent(item: LiveMenuItemRow): number {
  return computeDiscountInfo(item.basePriceMinorUnits, item.compareAtPriceMinorUnits)
    .discountPercent;
}

function matchesItemFilters(
  item: LiveMenuItemRow,
  filters: {
    query: string;
    categoryFilter: string;
    statusFilter: StatusFilter;
    dietaryFilter: DietaryFilter;
  },
): boolean {
  if (filters.categoryFilter !== "All" && item.categoryName !== filters.categoryFilter) {
    return false;
  }
  if (filters.dietaryFilter !== "all" && item.dietaryType !== filters.dietaryFilter) {
    return false;
  }
  if (filters.statusFilter === "offers" && getOfferPercent(item) <= 0) return false;
  if (filters.statusFilter === "featured" && !item.isFeatured) return false;
  if (filters.statusFilter === "sold_out" && item.isAvailable) return false;

  const q = filters.query.trim().toLowerCase();
  if (
    q &&
    !item.name.toLowerCase().includes(q) &&
    !item.categoryName.toLowerCase().includes(q) &&
    !(item.badgeLabel ?? "").toLowerCase().includes(q)
  ) {
    return false;
  }
  return true;
}

function sortMenuItems(list: LiveMenuItemRow[], sortKey: SortKey): LiveMenuItemRow[] {
  if (sortKey === "newest") return list;
  const copy = [...list];
  if (sortKey === "price_asc") {
    return copy.sort((a, b) => a.basePriceMinorUnits - b.basePriceMinorUnits);
  }
  if (sortKey === "price_desc") {
    return copy.sort((a, b) => b.basePriceMinorUnits - a.basePriceMinorUnits);
  }
  if (sortKey === "offer_desc") {
    return copy.sort((a, b) => getOfferPercent(b) - getOfferPercent(a));
  }
  return copy.sort((a, b) => a.name.localeCompare(b.name));
}

function feedbackClass(ok: boolean): string {
  return ok
    ? "border-success/25 bg-success/10 text-success"
    : "border-warning/30 bg-warning/10 text-foreground";
}

export function MenuBuilder({
  items,
  extraCategories = [],
}: Readonly<{
  items: LiveMenuItemRow[];
  extraCategories?: readonly string[];
}>) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [busy, startTransition] = useTransition();
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LiveMenuItemRow | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [groupByCategory, setGroupByCategory] = useState(true);
  const [collapsedCategories, setCollapsedCategories] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [photoBusy, setPhotoBusy] = useState(false);
  const [editPhotoBusy, setEditPhotoBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editingItem, setEditingItem] = useState<LiveMenuItemRow | null>(null);
  const [editMessage, setEditMessage] = useState<ActionResult | null>(null);
  const [toast, setToast] = useState<ActionResult | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await createMenuItemAction(prev, formData);
      if (result.ok) {
        formRef.current?.reset();
        setFormKey((k) => k + 1);
        setToast(result);
        setShowAddForm(false);
      }
      return result;
    },
    initialState,
  );

  const orderedCategories = useMemo(
    () => buildOrderedCategoryNames(items),
    [items],
  );

  const categorySuggestions = useMemo(() => {
    const merged = new Set([
      ...SUGGESTED_CATEGORIES,
      ...extraCategories,
      ...items.map((i) => i.categoryName),
    ]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [items, extraCategories]);

  const counts = useMemo(() => {
    const available = items.filter((i) => i.isAvailable).length;
    const onOffer = items.filter((i) => getOfferPercent(i) > 0).length;
    const featured = items.filter((i) => i.isFeatured).length;
    return {
      total: items.length,
      available,
      onOffer,
      featured,
      soldOut: items.length - available,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const matched = items.filter((item) =>
      matchesItemFilters(item, { query, categoryFilter, statusFilter, dietaryFilter }),
    );
    return sortMenuItems(matched, sortBy);
  }, [items, query, categoryFilter, statusFilter, dietaryFilter, sortBy]);

  const groupedFiltered = useMemo(
    () => groupItemsByCategory(filtered),
    [filtered],
  );

  const toggleCategoryCollapse = (name: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const hasFilters =
    Boolean(query.trim()) ||
    categoryFilter !== "All" ||
    statusFilter !== "all" ||
    dietaryFilter !== "all";

  const resetFilters = () => {
    setQuery("");
    setCategoryFilter("All");
    setStatusFilter("all");
    setDietaryFilter("all");
    setSortBy("newest");
  };

  const runAction = (fn: () => Promise<ActionResult>) => {
    startTransition(async () => {
      const res = await fn();
      setToast(res);
    });
  };

  const handleExportCsv = () => {
    downloadCsv(
      "snaptech-menu.csv",
      ["Name", "Category", "Dietary", "Price (INR)", "MRP (INR)", "Offer %", "GST %", "Prep (min)", "Special", "Available"],
      filtered.map((item) => [
        item.name,
        item.categoryName,
        item.dietaryType,
        (item.basePriceMinorUnits / 100).toFixed(2),
        item.compareAtPriceMinorUnits != null ? (item.compareAtPriceMinorUnits / 100).toFixed(2) : "",
        getOfferPercent(item) || "",
        (item.taxRateBasisPoints / 100).toString(),
        item.prepTimeMinutes,
        item.isFeatured ? "Yes" : "No",
        item.isAvailable ? "Available" : "Sold out",
      ]),
    );
  };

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
        setToast(res);
        setEditingItem(null);
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const kpiCards = [
    { label: "Total Dishes", value: counts.total, tone: "text-muted" },
    { label: "Available", value: counts.available, tone: "text-success" },
    { label: "On Offer", value: counts.onOffer, tone: "text-primary" },
    { label: "Sold out", value: counts.soldOut, tone: "text-danger" },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {kpiCards.map((card) => (
          <div key={card.label} className="surface-card rounded-2xl p-4">
            <p className={`text-[11px] font-semibold uppercase tracking-wider ${card.tone}`}>
              {card.label}
            </p>
            <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Compact Add Dish Header Bar (opens modal popup) */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Plus className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground">Menu Items</h2>
            <p className="text-xs text-muted">
              Photos, offers/% OFF, badges, GST &amp; prep time update live on QR menu.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="btn-primary !h-9 w-full !px-4 !text-xs sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Dish</span>
        </button>
      </div>

      {/* Global feedback banner */}
      {toast && (
        <output className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${feedbackClass(toast.ok)}`}>
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </output>
      )}

      {/* Pro Catalog Toolbar + Grid */}
      <div className="surface-panel rounded-2xl p-4 sm:p-6 space-y-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:pb-0">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? "bg-primary text-white"
                    : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dish, category, badge..."
                className="input-field !h-9 w-full !py-1.5 !pl-8 !text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                aria-label="Sort menu items"
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-foreground outline-none focus:border-primary sm:flex-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setGroupByCategory((prev) => !prev)}
                aria-pressed={groupByCategory}
                title="Toggle category-grouped view vs flat grid"
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  groupByCategory
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {groupByCategory ? (
                  <Layers className="h-3.5 w-3.5" />
                ) : (
                  <LayoutGrid className="h-3.5 w-3.5" />
                )}
                <span>{groupByCategory ? "Grouped" : "Flat"}</span>
              </button>

              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={handleExportCsv}
                className="btn-secondary !h-9 shrink-0 !px-3 !text-xs disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dietary filter + bulk actions row */}
        <div className="flex flex-col gap-2.5 border-t border-border/70 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:pb-0">
            {DIETARY_TABS.map((dt) => (
              <button
                key={dt.key}
                type="button"
                onClick={() => setDietaryFilter(dt.key)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  dietaryFilter === dt.key
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {dt.label}
              </button>
            ))}
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          {filtered.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                Bulk ({filtered.length}):
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() =>
                    bulkSetMenuAvailabilityAction(
                      filtered.map((i) => i.id),
                      true,
                    ),
                  )
                }
                className="rounded-lg border border-success/25 bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success hover:bg-success/20 disabled:opacity-50"
              >
                All Available
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() =>
                    bulkSetMenuAvailabilityAction(
                      filtered.map((i) => i.id),
                      false,
                    ),
                  )
                }
                className="rounded-lg border border-danger/25 bg-danger/10 px-2.5 py-1 text-[11px] font-semibold text-danger hover:bg-danger/20 disabled:opacity-50"
              >
                All Sold out
              </button>
            </div>
          )}
        </div>

        {/* Category pills with dish counts, sorted by Categories tab order */}
        {orderedCategories.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter("All")}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === "All"
                  ? "bg-foreground text-white"
                  : "border border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              All · {items.length}
            </button>
            {orderedCategories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setCategoryFilter(cat.name)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  categoryFilter === cat.name
                    ? "bg-foreground text-white"
                    : "border border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {cat.name} · {cat.count}
              </button>
            ))}
          </div>
        )}

        {(() => {
          if (filtered.length === 0) {
            return (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted">
                  <UtensilsCrossed className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-foreground">
                  {items.length === 0 ? "No menu items yet" : "No matching dishes"}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {items.length === 0
                    ? "Tap Add New Dish to publish your first dish or drink."
                    : "Try clearing your search or switching filters."}
                </p>
              </div>
            );
          }

          const renderCard = (item: LiveMenuItemRow) => (
            <MenuItemCard
              key={item.id}
              item={item}
              busy={busy}
              onToggleAvailable={(target) =>
                runAction(() =>
                  toggleMenuItemAvailabilityAction(target.id, !target.isAvailable),
                )
              }
              onToggleFeatured={(target) =>
                runAction(() =>
                  toggleMenuItemFeaturedAction(target.id, !target.isFeatured),
                )
              }
              onDuplicate={(target) =>
                runAction(() => duplicateMenuItemAction(target.id))
              }
              onEdit={(target) => {
                setEditMessage(null);
                setEditingItem(target);
              }}
              onDelete={(target) => setDeleteTarget(target)}
            />
          );

          if (!groupByCategory || categoryFilter !== "All") {
            return <div className="grid gap-3.5 sm:grid-cols-2">{filtered.map(renderCard)}</div>;
          }

          return (
            <div className="space-y-5">
              {groupedFiltered.map((group) => {
                const isCollapsed = collapsedCategories.has(group.name) && !query.trim();
                const isHiddenCategory = group.items.some((i) => i.categoryIsActive === false);
                return (
                  <section key={group.name} className="space-y-3">
                    <button
                      type="button"
                      onClick={() => toggleCategoryCollapse(group.name)}
                      aria-expanded={!isCollapsed}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2 text-left transition-colors hover:bg-surface-subtle"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                          {group.name}
                        </h3>
                        <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-muted tabular-nums border border-border/60">
                          {group.items.length}
                        </span>
                        {isHiddenCategory && (
                          <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-bold text-foreground">
                            Hidden on QR
                          </span>
                        )}
                      </div>
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                      ) : (
                        <ChevronUp className="h-4 w-4 shrink-0 text-muted" />
                      )}
                    </button>
                    {!isCollapsed && (
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {group.items.map(renderCard)}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Add Dish Modal */}
      <AppModal
        open={showAddForm}
        title="Add New Dish"
        subtitle="Photos, offers/% OFF, badges, GST & prep time update live on QR menu."
        onClose={() => setShowAddForm(false)}
        maxWidth="2xl"
      >
        <form ref={formRef} action={formAction} className="space-y-5">
          {state?.message && !state.ok && (
            <output className={`block rounded-xl border px-4 py-2.5 text-sm font-medium ${feedbackClass(false)}`}>
              {state.message}
            </output>
          )}

          <MenuItemFormFields
            key={formKey}
            idPrefix="add"
            categorySuggestions={categorySuggestions}
            onPhotoBusyChange={setPhotoBusy}
          />

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="btn-secondary !h-10 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || photoBusy}
              className="btn-primary !h-10 !px-5 !text-xs"
            >
              {(pending || photoBusy) && <Loader2 className="h-4 w-4 animate-spin" />}
              {!pending && !photoBusy && <Plus className="h-4 w-4" />}
              {getSubmitLabel(photoBusy, pending, "Add to live menu")}
            </button>
          </div>
        </form>
      </AppModal>

      {/* Edit Dish Modal */}
      <AppModal
        open={Boolean(editingItem)}
        title="Edit Dish"
        subtitle={editingItem?.name}
        onClose={() => setEditingItem(null)}
        maxWidth="2xl"
      >
        {editingItem && (
          <form onSubmit={handleEditSubmit} className="space-y-5">
            {editMessage && !editMessage.ok && (
              <div
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger"
              >
                {editMessage.message}
              </div>
            )}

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
                className="btn-secondary !h-10 !px-4 !text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit || editPhotoBusy}
                className="btn-primary !h-10 !px-5 !text-xs"
              >
                {(savingEdit || editPhotoBusy) && <Loader2 className="h-4 w-4 animate-spin" />}
                {getSubmitLabel(editPhotoBusy, savingEdit, "Save changes")}
              </button>
            </div>
          </form>
        )}
      </AppModal>

      {/* Delete Dish Modal */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Dish"
        itemName={deleteTarget?.name ?? ""}
        description="This item will be permanently removed from your live QR menu."
        confirmLabel="Delete Dish"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const targetId = deleteTarget.id;
          setDeleteTarget(null);
          runAction(() => deleteMenuItemAction(targetId));
        }}
      />
    </div>
  );
}
