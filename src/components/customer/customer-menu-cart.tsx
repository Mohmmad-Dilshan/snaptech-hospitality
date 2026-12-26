"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronUp,
  Clock,
  Image as ImageIcon,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/money";
import { computeDiscountInfo } from "@/modules/menu/offers";

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  basePriceMinorUnits: number;
  compareAtPriceMinorUnits: number | null;
  dietaryType: string;
  prepTimeMinutes: number;
  badgeLabel: string | null;
  isFeatured: boolean;
  imageUrl: string | null;
}

interface CustomerMenuCartProps {
  readonly token: string;
  readonly items: readonly PublicMenuItem[];
  readonly tableLabel?: string;
}

interface PlacedOrderConfirmation {
  orderNumber: string;
  totalMinorUnits: number;
  status: string;
}

function getDietaryColors(type: string): { border: string; dot: string } {
  if (type === "non_veg") return { border: "border-red-600", dot: "bg-red-600" };
  if (type === "egg") return { border: "border-amber-600", dot: "bg-amber-600" };
  return { border: "border-emerald-700", dot: "bg-emerald-700" };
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

function formatPriceShort(paise: number): string {
  return formatINR(paise).replace(".00", "");
}

function QtyControl({
  item,
  qty,
  onChange,
}: Readonly<{
  item: PublicMenuItem;
  qty: number;
  onChange: (id: string, delta: number) => void;
}>) {
  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => onChange(item.id, 1)}
        className="inline-flex h-9 items-center gap-1 rounded-xl border border-primary/30 bg-primary-soft px-4 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
      >
        <Plus className="h-3.5 w-3.5" />
        Add
      </button>
    );
  }

  return (
    <div className="inline-flex h-9 items-center gap-2.5 rounded-xl bg-primary px-2.5 text-white shadow-xs">
      <button
        type="button"
        aria-label={`Remove one ${item.name}`}
        onClick={() => onChange(item.id, -1)}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-4 text-center text-xs font-bold tabular-nums">{qty}</span>
      <button
        type="button"
        aria-label={`Add one ${item.name}`}
        onClick={() => onChange(item.id, 1)}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function CustomerMenuCart({ token, items, tableLabel }: CustomerMenuCartProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<PlacedOrderConfirmation | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.categoryName))).sort((a, b) =>
      a.localeCompare(b),
    );
    return ["All", ...unique];
  }, [items]);

  const featuredOrOfferItems = useMemo(() => {
    return items.filter(
      (i) =>
        i.isFeatured ||
        computeDiscountInfo(i.basePriceMinorUnits, i.compareAtPriceMinorUnits).hasDiscount,
    );
  }, [items]);

  const hasAnyOffer = useMemo(
    () =>
      items.some(
        (i) => computeDiscountInfo(i.basePriceMinorUnits, i.compareAtPriceMinorUnits).hasDiscount,
      ),
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (category !== "All" && i.categoryName !== category) return false;
      if (vegOnly && i.dietaryType !== "veg" && i.dietaryType !== "vegan") return false;
      if (
        offersOnly &&
        !computeDiscountInfo(i.basePriceMinorUnits, i.compareAtPriceMinorUnits).hasDiscount
      ) {
        return false;
      }
      if (
        q &&
        !i.name.toLowerCase().includes(q) &&
        !i.categoryName.toLowerCase().includes(q) &&
        !(i.description ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, category, vegOnly, offersOnly]);

  const cartItems = useMemo(() => {
    return items
      .map((item) => ({ item, qty: cart[item.id] ?? 0 }))
      .filter((entry) => entry.qty > 0);
  }, [items, cart]);

  const { totalCount, subtotalMinorUnits, totalSavingsMinorUnits } = useMemo(() => {
    let count = 0;
    let sum = 0;
    let saved = 0;
    for (const { item, qty } of cartItems) {
      count += qty;
      sum += item.basePriceMinorUnits * qty;
      const discount = computeDiscountInfo(
        item.basePriceMinorUnits,
        item.compareAtPriceMinorUnits,
      );
      if (discount.hasDiscount) {
        saved += discount.savingsMinorUnits * qty;
      }
    }
    return { totalCount: count, subtotalMinorUnits: sum, totalSavingsMinorUnits: saved };
  }, [cartItems]);

  const changeQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const placeOrder = async () => {
    setError(null);
    setPlacing(true);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? `ord_${crypto.randomUUID().replaceAll("-", "")}`
          : `ord_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

      const payload = {
        token,
        idempotencyKey,
        notes: notes.trim() || undefined,
        items: Object.entries(cart).map(([menuItemId, quantity]) => ({
          menuItemId,
          quantity,
        })),
      };

      const res = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not place your order.");
        return;
      }
      setConfirmation(data.order as PlacedOrderConfirmation);
      setCart({});
      setNotes("");
      setCartOpen(false);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  if (confirmation) {
    return (
      <div className="surface-panel rounded-3xl p-8 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-foreground">
            Order sent to kitchen!
          </h2>
          <p className="mt-1 text-sm text-muted">
            Sit back and relax — our team has received your order
            {tableLabel ? ` for ${tableLabel}` : ""}.
          </p>
        </div>
        <div className="mx-auto max-w-xs rounded-2xl border border-border bg-background p-4 text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-muted">Order #</span>
            <span className="font-mono font-bold text-foreground">{confirmation.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Status</span>
            <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold capitalize text-primary">
              {confirmation.status}
            </span>
          </div>
          <div className="flex justify-between border-t border-border pt-2.5 font-bold">
            <span className="text-foreground">Total (incl. GST)</span>
            <span className="text-foreground tabular-nums">
              {formatINR(confirmation.totalMinorUnits)}
            </span>
          </div>
        </div>
        <button type="button" onClick={() => setConfirmation(null)} className="btn-primary !px-6">
          Order more items
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-32">
      {/* Today's Offers & Specials Strip */}
      {featuredOrOfferItems.length > 0 && !search.trim() && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-1.5 px-0.5 text-xs font-extrabold uppercase tracking-wider text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Today&apos;s Specials &amp; Offers
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {featuredOrOfferItems.slice(0, 8).map((item) => {
              const discount = computeDiscountInfo(
                item.basePriceMinorUnits,
                item.compareAtPriceMinorUnits,
              );
              const qty = cart[item.id] ?? 0;
              return (
                <div
                  key={`spec-${item.id}`}
                  className="w-44 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-xs"
                >
                  <div className="relative h-28 w-full bg-surface-subtle">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted/40">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}
                    {discount.hasDiscount && (
                      <span className="absolute left-2 top-2 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                        {discount.discountPercent}% OFF
                      </span>
                    )}
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <DietaryMark type={item.dietaryType} />
                      <h3 className="truncate text-xs font-bold text-foreground">{item.name}</h3>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="tabular-nums leading-tight">
                        <div className="text-sm font-extrabold text-foreground">
                          {formatPriceShort(item.basePriceMinorUnits)}
                        </div>
                        {discount.hasDiscount && item.compareAtPriceMinorUnits != null && (
                          <div className="text-[10px] text-muted line-through">
                            {formatPriceShort(item.compareAtPriceMinorUnits)}
                          </div>
                        )}
                      </div>
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          className="rounded-lg bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                        >
                          + Add
                        </button>
                      ) : (
                        <span className="rounded-lg bg-primary px-2 py-1 text-[11px] font-bold text-white tabular-nums">
                          {qty} in cart
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search + Quick Filters */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes or drinks..."
              className="input-field !pl-10"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly((prev) => !prev)}
            aria-pressed={vegOnly}
            className={`shrink-0 inline-flex h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
              vegOnly
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            <DietaryMark type="veg" />
            Veg
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {hasAnyOffer && (
            <button
              type="button"
              onClick={() => setOffersOnly((prev) => !prev)}
              aria-pressed={offersOnly}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                offersOnly
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              <Tag className="h-3 w-3" />
              Offers
            </button>
          )}
          {categories.length > 2 &&
            categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  category === cat
                    ? "bg-foreground text-white"
                    : "border border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          {error}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="surface-panel rounded-2xl p-8 text-center text-sm text-muted">
          No matching menu items found.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const qty = cart[item.id] ?? 0;
            const discount = computeDiscountInfo(
              item.basePriceMinorUnits,
              item.compareAtPriceMinorUnits,
            );
            return (
              <div
                key={item.id}
                className="flex items-start gap-3.5 rounded-2xl border border-border bg-surface p-3.5 shadow-xs transition-colors hover:border-border-strong"
              >
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted/40">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                  {discount.hasDiscount && (
                    <span className="absolute left-1.5 top-1.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      {discount.discountPercent}% OFF
                    </span>
                  )}
                </div>

                <div className="flex min-h-24 min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DietaryMark type={item.dietaryType} />
                      <h3 className="truncate text-[15px] font-bold text-foreground">
                        {item.name}
                      </h3>
                      {item.badgeLabel && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {item.badgeLabel}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
                      <span>{item.categoryName}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Clock className="h-3 w-3" />~{item.prepTimeMinutes} min
                      </span>
                    </p>
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                      <span className="text-[15px] font-extrabold text-foreground">
                        {formatPriceShort(item.basePriceMinorUnits)}
                      </span>
                      {discount.hasDiscount && item.compareAtPriceMinorUnits != null && (
                        <>
                          <span className="text-xs text-muted line-through">
                            {formatPriceShort(item.compareAtPriceMinorUnits)}
                          </span>
                          <span className="text-[10px] font-bold text-success">
                            Save {formatPriceShort(discount.savingsMinorUnits)}
                          </span>
                        </>
                      )}
                    </div>

                    <QtyControl item={item} qty={qty} onChange={changeQty} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Expandable Cart Sheet */}
      {totalCount > 0 && cartOpen && (
        <dialog
          open
          aria-modal="true"
          aria-label="Your order summary"
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-end justify-center border-0 bg-black/45 p-0 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-xl rounded-t-3xl border border-border bg-surface p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold text-foreground">Your Order</h2>
                <p className="text-xs text-muted">
                  {totalCount} {totalCount === 1 ? "item" : "items"}
                  {tableLabel ? ` · ${tableLabel}` : ""}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close order summary"
                onClick={() => setCartOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {totalSavingsMinorUnits > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 tabular-nums">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                Yay! You&apos;re saving {formatPriceShort(totalSavingsMinorUnits)} on this order.
              </div>
            )}

            <ul className="max-h-56 divide-y divide-border overflow-y-auto">
              {cartItems.map(({ item, qty }) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <DietaryMark type={item.dietaryType} />
                      <span className="truncate text-sm font-semibold text-foreground">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span className="font-semibold text-foreground">
                        {formatPriceShort(item.basePriceMinorUnits * qty)}
                      </span>
                      {item.compareAtPriceMinorUnits != null &&
                        item.compareAtPriceMinorUnits > item.basePriceMinorUnits && (
                          <span className="text-muted line-through">
                            {formatPriceShort(item.compareAtPriceMinorUnits * qty)}
                          </span>
                        )}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-lg bg-primary-soft px-2 py-1 text-primary">
                    <button type="button" onClick={() => changeQty(item.id, -1)}>
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-4 text-center text-xs font-bold tabular-nums">
                      {qty}
                    </span>
                    <button type="button" onClick={() => changeQty(item.id, 1)}>
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note for kitchen (e.g. less spicy, no sugar)"
              className="input-field !text-xs"
            />

            <button
              type="button"
              disabled={placing}
              onClick={placeOrder}
              className="btn-primary w-full !py-3"
            >
              {placing && <Loader2 className="h-4 w-4 animate-spin" />}
              {placing
                ? "Sending to kitchen..."
                : `Place order · ${formatINR(subtotalMinorUnits)} + GST`}
            </button>
          </div>
        </dialog>
      )}

      {/* Sticky Bottom Checkout Bar */}
      {totalCount > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
          <div className="mx-auto max-w-xl overflow-hidden rounded-2xl bg-admin-bg text-white shadow-2xl">
            {totalSavingsMinorUnits > 0 && (
              <div className="bg-emerald-600 px-4 py-1 text-center text-[11px] font-bold text-white tabular-nums">
                You&apos;re saving {formatPriceShort(totalSavingsMinorUnits)} on this order!
              </div>
            )}
            <div className="flex items-center justify-between gap-3 p-3.5">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1 text-xs font-medium text-white/70">
                    {totalCount} {totalCount === 1 ? "item" : "items"} · View cart
                    <ChevronUp className="h-3.5 w-3.5" />
                  </p>
                  <p className="text-base font-extrabold tabular-nums">
                    {formatINR(subtotalMinorUnits)}{" "}
                    <span className="text-[11px] font-normal text-white/60">+ GST</span>
                  </p>
                </div>
              </button>
              <button
                type="button"
                disabled={placing}
                onClick={() => setCartOpen(true)}
                className="shrink-0 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-dark transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
