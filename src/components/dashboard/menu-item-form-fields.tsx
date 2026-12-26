"use client";

import { useState } from "react";
import { Clock, Sparkles, Tag } from "lucide-react";
import { formatINR, rupeesToPaise } from "@/lib/money";
import { DishPhotoUploader } from "@/components/dashboard/dish-photo-uploader";
import { computeDiscountInfo, MENU_BADGE_OPTIONS } from "@/modules/menu/offers";

export const SUGGESTED_CATEGORIES = [
  "Beverages",
  "Starters",
  "Mains",
  "Breads",
  "Desserts",
  "Snacks",
];

const DIETARY_OPTIONS = [
  { value: "veg", label: "Veg" },
  { value: "non_veg", label: "Non-Veg" },
  { value: "egg", label: "Egg" },
  { value: "vegan", label: "Vegan" },
] as const;

const GST_PRESETS = [0, 5, 12, 18] as const;
const PREP_PRESETS = [5, 10, 15, 20, 30] as const;

function getDietaryColors(type: string): { border: string; dot: string } {
  if (type === "non_veg") return { border: "border-red-600", dot: "bg-red-600" };
  if (type === "egg") return { border: "border-amber-600", dot: "bg-amber-600" };
  return { border: "border-emerald-700", dot: "bg-emerald-700" };
}

export function DietaryMark({ type }: Readonly<{ type: string }>) {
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

export interface MenuItemFormDefaults {
  name?: string;
  categoryName?: string;
  priceRupees?: string;
  compareAtPriceRupees?: string;
  dietaryType?: string;
  gstPercent?: string;
  prepTimeMinutes?: string;
  badgeLabel?: string;
  isFeatured?: boolean;
  description?: string;
  imageUrl?: string | null;
}

interface MenuItemFormFieldsProps {
  readonly idPrefix: string;
  readonly categorySuggestions: readonly string[];
  readonly defaults?: MenuItemFormDefaults;
  readonly onPhotoBusyChange?: (busy: boolean) => void;
}

export function MenuItemFormFields({
  idPrefix,
  categorySuggestions,
  defaults,
  onPhotoBusyChange,
}: MenuItemFormFieldsProps) {
  const [priceRupees, setPriceRupees] = useState(defaults?.priceRupees ?? "");
  const [mrpRupees, setMrpRupees] = useState(defaults?.compareAtPriceRupees ?? "");
  const [dietaryType, setDietaryType] = useState(defaults?.dietaryType ?? "veg");
  const [gstPercent, setGstPercent] = useState(defaults?.gstPercent ?? "5");
  const [prepTime, setPrepTime] = useState(defaults?.prepTimeMinutes ?? "10");
  const [badgeLabel, setBadgeLabel] = useState(defaults?.badgeLabel ?? "");
  const [isFeatured, setIsFeatured] = useState(defaults?.isFeatured ?? false);

  const sellingNum = Number(priceRupees);
  const mrpNum = Number(mrpRupees);
  const discount =
    priceRupees !== "" && mrpRupees !== "" && Number.isFinite(sellingNum) && Number.isFinite(mrpNum)
      ? computeDiscountInfo(rupeesToPaise(sellingNum), rupeesToPaise(mrpNum))
      : { hasDiscount: false, discountPercent: 0, savingsMinorUnits: 0 };

  const datalistId = `${idPrefix}-cat-list`;

  return (
    <div className="space-y-5">
      <DishPhotoUploader initialUrl={defaults?.imageUrl} onBusyChange={onPhotoBusyChange} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-name`} className="block text-xs font-semibold text-foreground">
            Item name
          </label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            required
            defaultValue={defaults?.name ?? ""}
            placeholder="e.g. Cappuccino or Paneer Tikka"
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-cat`} className="block text-xs font-semibold text-foreground">
            Category
          </label>
          <input
            id={`${idPrefix}-cat`}
            name="categoryName"
            list={datalistId}
            required
            defaultValue={defaults?.categoryName ?? "Beverages"}
            placeholder="e.g. Beverages"
            className="input-field mt-1.5"
          />
          <datalist id={datalistId}>
            {categorySuggestions.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Pricing: Offer/Selling Price + MRP Cut Price */}
      <div className="rounded-2xl border border-border bg-background/60 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Tag className="h-3.5 w-3.5 text-primary" />
            Pricing &amp; Offer (Cut Price)
          </div>
          {discount.hasDiscount && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
              {discount.discountPercent}% OFF · Save {formatINR(discount.savingsMinorUnits).replace(".00", "")}
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${idPrefix}-price`} className="block text-xs font-semibold text-foreground">
              Selling / Offer price (₹)
            </label>
            <input
              id={`${idPrefix}-price`}
              name="priceRupees"
              type="number"
              min="0"
              step="0.01"
              required
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="180"
              className="input-field mt-1.5 tabular-nums font-semibold"
            />
          </div>

          <div>
            <label htmlFor={`${idPrefix}-mrp`} className="block text-xs font-semibold text-foreground">
              Original / Cut price (₹){" "}
              <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id={`${idPrefix}-mrp`}
              name="compareAtPriceRupees"
              type="number"
              min="0"
              step="0.01"
              value={mrpRupees}
              onChange={(e) => setMrpRupees(e.target.value)}
              placeholder="250"
              className="input-field mt-1.5 tabular-nums"
            />
          </div>
        </div>

        {discount.hasDiscount && (
          <p className="text-xs text-muted tabular-nums">
            Customers will see:{" "}
            <strong className="text-sm font-extrabold text-foreground">
              {formatINR(rupeesToPaise(sellingNum)).replace(".00", "")}
            </strong>{" "}
            <span className="line-through text-muted/80">
              {formatINR(rupeesToPaise(mrpNum)).replace(".00", "")}
            </span>{" "}
            <span className="font-bold text-success">{discount.discountPercent}% OFF</span>
          </p>
        )}
      </div>

      {/* Dietary + GST */}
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
          <label htmlFor={`${idPrefix}-gst`} className="block text-xs font-semibold text-foreground">
            GST (%)
          </label>
          <div className="mt-1.5 flex items-center gap-1.5">
            <div className="flex gap-1">
              {GST_PRESETS.map((rate) => {
                const active = Number(gstPercent) === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setGstPercent(String(rate))}
                    className={`h-10 rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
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
              id={`${idPrefix}-gst`}
              name="gstPercent"
              type="number"
              min="0"
              max="28"
              step="0.5"
              value={gstPercent}
              onChange={(e) => setGstPercent(e.target.value)}
              className="input-field !h-10 min-w-0 flex-1 text-center tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Badge + Prep Time + Featured */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="block text-xs font-semibold text-foreground">
            Highlight badge <span className="font-normal text-muted">(optional)</span>
          </span>
          <input type="hidden" name="badgeLabel" value={badgeLabel} />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {MENU_BADGE_OPTIONS.map((tag) => {
              const selected = badgeLabel === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setBadgeLabel(selected ? "" : tag)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    selected
                      ? "border-amber-500 bg-amber-50 text-amber-900"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor={`${idPrefix}-prep`}
              className="flex items-center gap-1 text-xs font-semibold text-foreground"
            >
              <Clock className="h-3.5 w-3.5 text-muted" />
              Prep time (minutes)
            </label>
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="flex gap-1">
                {PREP_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setPrepTime(String(mins))}
                    className={`h-9 rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                      Number(prepTime) === mins
                        ? "border-foreground bg-foreground text-white"
                        : "border-border bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
              <input
                id={`${idPrefix}-prep`}
                name="prepTimeMinutes"
                type="number"
                min="0"
                max="240"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                className="input-field !h-9 w-16 text-center tabular-nums"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-subtle transition-colors">
            <input
              type="checkbox"
              name="isFeatured"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Show in Today&apos;s Specials at top of QR menu
          </label>
        </div>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-desc`} className="block text-xs font-semibold text-foreground">
          Short description <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id={`${idPrefix}-desc`}
          name="description"
          defaultValue={defaults?.description ?? ""}
          placeholder="Rich espresso with velvety steamed milk"
          className="input-field mt-1.5"
        />
      </div>
    </div>
  );
}
