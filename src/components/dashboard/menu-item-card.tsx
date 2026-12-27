"use client";

import { useState } from "react";
import {
  Clock,
  Copy,
  Image as ImageIcon,
  Pencil,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import { DietaryMark } from "@/components/dashboard/menu-item-form-fields";
import { computeDiscountInfo } from "@/modules/menu/offers";
import type { LiveMenuItemRow } from "@/components/dashboard/menu-builder";

interface MenuItemCardProps {
  readonly item: LiveMenuItemRow;
  readonly busy: boolean;
  readonly onToggleAvailable: (item: LiveMenuItemRow) => void;
  readonly onToggleFeatured: (item: LiveMenuItemRow) => void;
  readonly onDuplicate: (item: LiveMenuItemRow) => void;
  readonly onEdit: (item: LiveMenuItemRow) => void;
  readonly onDelete: (item: LiveMenuItemRow) => void;
}

export function MenuItemCard({
  item,
  busy,
  onToggleAvailable,
  onToggleFeatured,
  onDuplicate,
  onEdit,
  onDelete,
}: MenuItemCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const discount = computeDiscountInfo(
    item.basePriceMinorUnits,
    item.compareAtPriceMinorUnits,
  );

  return (
    <div
      className={`flex items-start gap-3.5 rounded-2xl border p-3.5 transition-colors hover:border-border-strong hover:bg-surface ${
        item.isAvailable
          ? "border-border bg-background/40"
          : "border-danger/20 bg-danger/[0.025] opacity-85"
      }`}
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
            <Sparkles
              className="h-3.5 w-3.5 shrink-0 text-amber-500"
              aria-label="Featured special"
            />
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

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleAvailable(item)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
              item.isAvailable
                ? "border-success/25 bg-success/10 text-success hover:bg-success/20"
                : "border-danger/25 bg-danger/10 text-danger hover:bg-danger/20"
            }`}
          >
            {item.isAvailable ? "Available" : "Sold out"}
          </button>

          <button
            type="button"
            disabled={busy}
            aria-label={item.isFeatured ? `Unfeature ${item.name}` : `Feature ${item.name}`}
            aria-pressed={item.isFeatured}
            title={item.isFeatured ? "Remove from Specials" : "Star as Special / Featured"}
            onClick={() => onToggleFeatured(item)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
              item.isFeatured
                ? "border-amber-300 bg-amber-50 text-amber-600"
                : "border-border bg-surface text-muted hover:text-amber-600"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={busy}
            aria-label={`Duplicate ${item.name}`}
            title="Duplicate dish to create a variant quickly"
            onClick={() => onDuplicate(item)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:border-primary/35 hover:text-primary disabled:opacity-50"
          >
            <Copy className="h-3 w-3" />
          </button>

          <button
            type="button"
            aria-label={`Edit ${item.name}`}
            onClick={() => onEdit(item)}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-surface px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-surface-subtle"
          >
            <Pencil className="h-3 w-3" />
            Edit
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(item);
                }}
                className="inline-flex h-7 items-center rounded-full bg-danger px-2.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="inline-flex h-7 items-center rounded-full border border-border bg-surface px-2 text-[11px] font-semibold text-muted hover:text-foreground"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label={`Delete ${item.name}`}
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:border-danger/35 hover:text-danger disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
