"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Image as ImageIcon,
  Loader2,
  Minus,
  PackagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import { buildOptimizedCloudinaryUrl } from "@/lib/storage/cloudinary-url";
import { AppModal, ConfirmDeleteModal } from "@/components/shared/app-modal";
import { DietaryMark } from "@/components/shared/dietary-mark";
import { DishPhotoUploader } from "@/components/dashboard/dish-photo-uploader";
import type { LiveMenuItemRow } from "@/components/dashboard/menu-builder";
import {
  createMenuItemAction,
  deleteMenuItemAction,
  toggleMenuItemAvailabilityAction,
} from "@/modules/menu/actions";
import {
  COMBO_BADGE_LABEL,
  DEFAULT_COMBO_CATEGORY,
  buildComboDescription,
  computeComboRegularMinorUnits,
  inferComboDietaryType,
  isComboMenuItem,
} from "@/modules/menu/combos";
import { computeDiscountInfo } from "@/modules/menu/offers";

function formatShort(paise: number): string {
  return formatINR(paise).replace(".00", "");
}

function ComboCard({
  item,
  busy,
  onToggle,
  onDelete,
}: Readonly<{
  item: LiveMenuItemRow;
  busy: boolean;
  onToggle: () => void;
  onDelete: () => void;
}>) {
  const discount = computeDiscountInfo(
    item.basePriceMinorUnits,
    item.compareAtPriceMinorUnits,
  );
  const imgUrl = item.imageUrl ? buildOptimizedCloudinaryUrl(item.imageUrl) : null;

  return (
    <article className="surface-panel flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="relative h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle">
          {imgUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imgUrl} alt={item.name} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted">
              <ImageIcon className="h-5 w-5" />
            </span>
          )}
          <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white shadow-xs">
            COMBO
          </span>
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <DietaryMark type={item.dietaryType} />
            <h4 className="truncate text-sm font-bold text-foreground">{item.name}</h4>
          </div>
          {item.description && (
            <p className="line-clamp-2 text-[11px] leading-snug text-muted">
              {item.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-sm font-extrabold text-foreground tabular-nums">
              {formatShort(item.basePriceMinorUnits)}
            </span>
            {discount.hasDiscount && item.compareAtPriceMinorUnits != null && (
              <>
                <span className="text-xs text-muted line-through tabular-nums">
                  {formatShort(item.compareAtPriceMinorUnits)}
                </span>
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-extrabold text-success">
                  {discount.discountPercent}% OFF
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border/70 pt-2.5 sm:border-t-0 sm:pt-0">
        <button
          type="button"
          disabled={busy}
          onClick={onToggle}
          className={`h-8 rounded-xl border px-3 text-[11px] font-bold transition-colors disabled:opacity-50 ${
            item.isAvailable
              ? "border-success/25 bg-success/10 text-success"
              : "border-border bg-surface-subtle text-muted"
          }`}
        >
          {item.isAvailable ? "Live" : "Sold Out"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          aria-label={`Delete combo ${item.name}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-muted hover:border-danger/30 hover:text-danger disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}

export function MenuComboManager({
  items,
}: Readonly<{
  items: readonly LiveMenuItemRow[];
}>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LiveMenuItemRow | null>(null);

  const combos = useMemo(() => items.filter(isComboMenuItem), [items]);
  const pickableItems = useMemo(
    () => items.filter((item) => !isComboMenuItem(item)),
    [items],
  );

  const [builderOpen, setBuilderOpen] = useState(false);
  const [dishSearch, setDishSearch] = useState("");
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [comboName, setComboName] = useState("");
  const [comboPrice, setComboPrice] = useState("");
  const [customMrp, setCustomMrp] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [comboCategory, setComboCategory] = useState(DEFAULT_COMBO_CATEGORY);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadBusy, setUploadBusy] = useState(false);

  const selections = useMemo(
    () =>
      pickableItems
        .map((item) => ({ item, qty: selectedQty[item.id] ?? 0 }))
        .filter((entry) => entry.qty > 0),
    [pickableItems, selectedQty],
  );

  const autoRegularPaise = useMemo(
    () => computeComboRegularMinorUnits(selections),
    [selections],
  );
  const effectiveMrpPaise = customMrp.trim()
    ? Math.round((Number(customMrp) || 0) * 100)
    : autoRegularPaise;
  const comboPricePaise = Math.round((Number(comboPrice) || 0) * 100);
  const liveDiscount = computeDiscountInfo(comboPricePaise, effectiveMrpPaise || null);
  const inferredDietary = useMemo(
    () => inferComboDietaryType(selections),
    [selections],
  );

  const filteredPickable = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    if (!q) return pickableItems;
    return pickableItems.filter(
      (it) =>
        it.name.toLowerCase().includes(q) ||
        it.categoryName.toLowerCase().includes(q),
    );
  }, [pickableItems, dishSearch]);

  const changeQty = (id: string, delta: number) => {
    setSelectedQty((prev) => {
      const next = Math.max(0, Math.min(20, (prev[id] ?? 0) + delta));
      const copy = { ...prev };
      if (next === 0) {
        delete copy[id];
      } else {
        copy[id] = next;
      }
      return copy;
    });
  };

  const resetBuilder = () => {
    setSelectedQty({});
    setComboName("");
    setComboPrice("");
    setCustomMrp("");
    setExtraNote("");
    setImageUrl("");
    setDishSearch("");
  };

  const handleCreateCombo = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!comboName.trim()) {
      setFeedback({ ok: false, text: "Please enter a combo offer name." });
      return;
    }
    if (!comboPrice.trim() || Number(comboPrice) <= 0) {
      setFeedback({ ok: false, text: "Please enter a valid combo offer price." });
      return;
    }

    const description = buildComboDescription(selections, extraNote);
    const fd = new FormData();
    fd.set("name", comboName.trim());
    fd.set("categoryName", comboCategory.trim() || DEFAULT_COMBO_CATEGORY);
    fd.set("priceRupees", comboPrice.trim());
    if (effectiveMrpPaise > comboPricePaise) {
      fd.set("compareAtPriceRupees", String(effectiveMrpPaise / 100));
    }
    fd.set("dietaryType", inferredDietary);
    fd.set("description", description);
    if (imageUrl.trim()) fd.set("imageUrl", imageUrl.trim());
    fd.set("gstPercent", "5");
    fd.set("prepTimeMinutes", "12");
    fd.set("badgeLabel", COMBO_BADGE_LABEL);
    fd.set("isFeatured", "true");

    setBusyId("create");
    startTransition(async () => {
      const res = await createMenuItemAction(null, fd);
      setBusyId(null);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) {
        resetBuilder();
        setBuilderOpen(false);
        router.refresh();
      }
    });
  };

  const handleToggle = (item: LiveMenuItemRow) => {
    setBusyId(item.id);
    startTransition(async () => {
      const res = await toggleMenuItemAvailabilityAction(item.id, !item.isAvailable);
      setBusyId(null);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    });
  };

  const handleDelete = (item: LiveMenuItemRow) => {
    setBusyId(item.id);
    startTransition(async () => {
      const res = await deleteMenuItemAction(item.id);
      setBusyId(null);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground">
              Combo Offers{" "}
              <span className="text-xs font-semibold text-muted tabular-nums">
                ({combos.length})
              </span>
            </h3>
            <p className="text-xs text-muted">
              Bundle dishes (e.g. Burger + Fries + Coke) with auto cut-price &amp; % OFF badge on QR menu.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setBuilderOpen(true);
          }}
          className="btn-primary !h-9 w-full !px-4 !text-xs sm:w-auto"
        >
          <PackagePlus className="h-4 w-4" />
          <span>New Combo Offer</span>
        </button>
      </div>

      {feedback && (
        <output
          className={`block rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </output>
      )}

      {/* Existing Combos List */}
      {combos.length === 0 ? (
        <div className="surface-panel rounded-2xl p-8 text-center space-y-2.5">
          <PackagePlus className="mx-auto h-7 w-7 text-muted/60" />
          <p className="text-sm font-semibold text-foreground">No combo offers yet</p>
          <p className="mx-auto max-w-sm text-xs text-muted">
            Create your first combo and it will show live in{" "}
            <strong>Today&apos;s Specials &amp; Offers</strong> on your QR menu.
          </p>
          <button
            type="button"
            onClick={() => setBuilderOpen(true)}
            className="btn-primary !h-9 !px-4 !text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create First Combo</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {combos.map((item) => (
            <ComboCard
              key={item.id}
              item={item}
              busy={pending && busyId === item.id}
              onToggle={() => handleToggle(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* New Combo Offer Modal */}
      <AppModal
        open={builderOpen}
        title="New Combo Offer"
        subtitle="Pick dishes, set an offer price, and publish live to your QR menu."
        onClose={() => setBuilderOpen(false)}
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateCombo} className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                1. Pick dishes included ({selections.length} selected)
              </p>
              {autoRegularPaise > 0 && (
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary tabular-nums">
                  Auto MRP: {formatShort(autoRegularPaise)}
                </span>
              )}
            </div>

            {pickableItems.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Search dishes to add to combo..."
                  className="input-field !py-2 !pl-9 !text-xs"
                />
              </div>
            )}

            {filteredPickable.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted">
                Add individual dishes first — or enter a combo manually with its MRP below.
              </p>
            ) : (
              <div className="grid max-h-52 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredPickable.map((dish) => {
                  const qty = selectedQty[dish.id] ?? 0;
                  const active = qty > 0;
                  return (
                    <div
                      key={dish.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                        active
                          ? "border-primary bg-primary-soft/60"
                          : "border-border bg-background"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <DietaryMark type={dish.dietaryType} />
                          <span className="truncate text-xs font-semibold text-foreground">
                            {dish.name}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                          {formatShort(dish.basePriceMinorUnits)}
                        </p>
                      </div>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => changeQty(dish.id, 1)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-primary/30 bg-surface px-2.5 text-[11px] font-bold text-primary hover:bg-primary hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                          Add
                        </button>
                      ) : (
                        <div className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-primary px-1.5 text-white">
                          <button
                            type="button"
                            aria-label={`Remove one ${dish.name}`}
                            onClick={() => changeQty(dish.id, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-3.5 text-center text-[11px] font-bold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one ${dish.name}`}
                            onClick={() => changeQty(dish.id, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid gap-4 border-t border-border pt-4 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                2. Combo name &amp; offer price
              </p>

              <label className="block space-y-1 text-[11px] font-semibold text-muted">
                <span>Combo Offer Name *</span>
                <input
                  required
                  value={comboName}
                  onChange={(e) => setComboName(e.target.value)}
                  placeholder="e.g. Cafe Duo Combo (Pizza + Coffee)"
                  maxLength={100}
                  className="input-field !py-2 !text-xs text-foreground"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-[11px] font-semibold text-muted">
                  <span>Combo Price (₹) *</span>
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    value={comboPrice}
                    onChange={(e) => setComboPrice(e.target.value)}
                    placeholder="e.g. 399"
                    className="input-field !py-2 !text-xs font-bold tabular-nums text-foreground"
                  />
                </label>

                <label className="block space-y-1 text-[11px] font-semibold text-muted">
                  <span>Regular / Cut Price (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={customMrp}
                    onChange={(e) => setCustomMrp(e.target.value)}
                    placeholder={
                      autoRegularPaise > 0
                        ? `Auto: ${autoRegularPaise / 100}`
                        : "e.g. 527"
                    }
                    className="input-field !py-2 !text-xs tabular-nums text-foreground"
                  />
                </label>
              </div>

              {liveDiscount.hasDiscount && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    Customers save {formatShort(liveDiscount.savingsMinorUnits)} ({liveDiscount.discountPercent}% OFF)
                  </span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-[11px] font-semibold text-muted">
                  <span>Menu Category</span>
                  <input
                    value={comboCategory}
                    onChange={(e) => setComboCategory(e.target.value)}
                    maxLength={60}
                    className="input-field !py-2 !text-xs text-foreground"
                  />
                </label>
                <label className="block space-y-1 text-[11px] font-semibold text-muted">
                  <span>Extra Note (optional)</span>
                  <input
                    value={extraNote}
                    onChange={(e) => setExtraNote(e.target.value)}
                    placeholder="e.g. Serves 2"
                    maxLength={120}
                    className="input-field !py-2 !text-xs text-foreground"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                3. Combo photo (optional)
              </p>
              <DishPhotoUploader
                initialUrl={imageUrl}
                onUrlChange={setImageUrl}
                onBusyChange={setUploadBusy}
                fieldName="comboImageUrl"
                inputId="combo-photo-input"
                label="Upload Combo Photo"
                hint="Square or landscape photo looks best in the Offers strip."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3.5">
            <button
              type="button"
              onClick={resetBuilder}
              className="btn-secondary !h-9 !px-4 !text-xs"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setBuilderOpen(false)}
              className="btn-secondary !h-9 !px-4 !text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || uploadBusy}
              className="btn-primary !h-9 !px-5 !text-xs disabled:opacity-60"
            >
              {busyId === "create" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PackagePlus className="h-3.5 w-3.5" />
              )}
              <span>Publish Combo</span>
            </button>
          </div>
        </form>
      </AppModal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Combo Offer"
        itemName={deleteTarget?.name ?? ""}
        description="This combo offer will be removed from your live QR menu immediately."
        confirmLabel="Delete Combo"
        busy={pending && Boolean(deleteTarget) && busyId === deleteTarget?.id}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          handleDelete(target);
        }}
      />
    </div>
  );
}
