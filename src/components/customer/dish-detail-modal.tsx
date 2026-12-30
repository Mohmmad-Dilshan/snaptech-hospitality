"use client";

import { Clock, Image as ImageIcon, Minus, Plus, X } from "lucide-react";
import { formatINR } from "@/lib/money";
import { DietaryMark } from "@/components/shared/dietary-mark";
import { buildOptimizedCloudinaryUrl } from "@/lib/storage/cloudinary-url";
import { CUSTOMER_COPY, type CustomerLang } from "@/lib/i18n/customer";
import { computeDiscountInfo } from "@/modules/menu/offers";
import type { PublicMenuItem } from "@/components/customer/customer-menu-cart";

function formatShort(paise: number): string {
  return formatINR(paise).replace(".00", "");
}

export function DishDetailModal({
  item,
  qty,
  lang,
  viewOnly = false,
  onClose,
  onChangeQty,
}: Readonly<{
  item: PublicMenuItem;
  qty: number;
  lang: CustomerLang;
  viewOnly?: boolean;
  onClose: () => void;
  onChangeQty: (id: string, delta: number) => void;
}>) {
  const copy = CUSTOMER_COPY[lang];
  const discount = computeDiscountInfo(
    item.basePriceMinorUnits,
    item.compareAtPriceMinorUnits,
  );
  const gstPct = (item.taxRateBasisPoints / 100).toFixed(item.taxRateBasisPoints % 100 === 0 ? 0 : 1);

  return (
    <dialog
      open
      aria-modal="true"
      aria-label={item.name}
      className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-end justify-center border-0 bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl">
        <div className="relative h-56 w-full bg-surface-subtle">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={buildOptimizedCloudinaryUrl(item.imageUrl)}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted/40">
              <ImageIcon className="h-10 w-10" />
            </div>
          )}
          <button
            type="button"
            aria-label={copy.close}
            onClick={onClose}
            className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs hover:bg-black/75"
          >
            <X className="h-4 w-4" />
          </button>
          {discount.hasDiscount && (
            <span className="absolute left-3 top-3 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
              {discount.discountPercent}% OFF
            </span>
          )}
        </div>

        <div className="space-y-4 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DietaryMark type={item.dietaryType} />
              <h2 className="text-lg font-extrabold text-foreground">{item.name}</h2>
              {item.badgeLabel && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  {item.badgeLabel}
                </span>
              )}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{item.categoryName}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {copy.prepTime(item.prepTimeMinutes)}
              </span>
              <span>·</span>
              <span>{gstPct}% GST</span>
            </p>
            {item.description && (
              <p className="mt-3 text-sm leading-relaxed text-muted">{item.description}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <div className="tabular-nums">
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-foreground">
                  {formatShort(item.basePriceMinorUnits)}
                </span>
                {discount.hasDiscount && item.compareAtPriceMinorUnits != null && (
                  <span className="text-sm text-muted line-through">
                    {formatShort(item.compareAtPriceMinorUnits)}
                  </span>
                )}
              </div>
              {discount.hasDiscount && (
                <p className="text-[11px] font-bold text-success">
                  {copy.saveChip(formatShort(discount.savingsMinorUnits))}
                </p>
              )}
            </div>

            {viewOnly && (
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary !h-11 !px-5 !text-xs"
              >
                {copy.close}
              </button>
            )}
            {!viewOnly && qty === 0 && (
              <button
                type="button"
                onClick={() => onChangeQty(item.id, 1)}
                className="btn-primary !h-11 !px-5 !text-xs"
              >
                <Plus className="h-4 w-4" />
                {copy.addToOrder}
              </button>
            )}
            {!viewOnly && qty > 0 && (
              <div className="inline-flex h-11 items-center gap-4 rounded-xl bg-primary px-4 text-white">
                <button
                  type="button"
                  aria-label={`Remove one ${item.name}`}
                  onClick={() => onChangeQty(item.id, -1)}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-4 text-center text-sm font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  aria-label={`Add one ${item.name}`}
                  onClick={() => onChangeQty(item.id, 1)}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
