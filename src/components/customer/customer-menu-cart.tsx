"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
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
import { calculateTaxMinorUnits, formatINR } from "@/lib/money";
import { DietaryMark } from "@/components/shared/dietary-mark";
import {
  OrderTrackerCard,
  type TrackedOrder,
} from "@/components/customer/order-tracker-card";
import { computeDiscountInfo } from "@/modules/menu/offers";

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  basePriceMinorUnits: number;
  compareAtPriceMinorUnits: number | null;
  taxRateBasisPoints: number;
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

function getStorageKey(token: string): string {
  return `snaptech_active_order_${token.slice(0, 16)}`;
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
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [orderOverrideNo, setOrderOverrideNo] = useState<string | null | undefined>(undefined);
  const [loadingSavedOrder, setLoadingSavedOrder] = useState(false);

  const storedOrderNo = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        const stored = globalThis.localStorage.getItem(getStorageKey(token));
        return stored && /^ORD-[A-Z0-9]{4,12}$/.test(stored) ? stored : null;
      } catch {
        return null;
      }
    },
    () => null,
  );
  const savedOrderNo = orderOverrideNo === undefined ? storedOrderNo : orderOverrideNo;
  const setSavedOrderNo = (value: string | null) => setOrderOverrideNo(value);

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

  const {
    totalCount,
    subtotalMinorUnits,
    taxMinorUnits,
    grandTotalMinorUnits,
    totalSavingsMinorUnits,
  } = useMemo(() => {
    let count = 0;
    let sum = 0;
    let tax = 0;
    let saved = 0;
    for (const { item, qty } of cartItems) {
      count += qty;
      const lineSub = item.basePriceMinorUnits * qty;
      sum += lineSub;
      tax += calculateTaxMinorUnits(lineSub, item.taxRateBasisPoints);
      const discount = computeDiscountInfo(
        item.basePriceMinorUnits,
        item.compareAtPriceMinorUnits,
      );
      if (discount.hasDiscount) {
        saved += discount.savingsMinorUnits * qty;
      }
    }
    return {
      totalCount: count,
      subtotalMinorUnits: sum,
      taxMinorUnits: tax,
      grandTotalMinorUnits: sum + tax,
      totalSavingsMinorUnits: saved,
    };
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

  const openSavedOrderTracker = async () => {
    if (!savedOrderNo) return;
    setLoadingSavedOrder(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ token, orderNumber: savedOrderNo });
      const res = await fetch(`/api/customer/orders/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.order) {
        setSavedOrderNo(null);
        try {
          globalThis.localStorage.removeItem(getStorageKey(token));
        } catch {
          // ignore
        }
        setError(data?.error?.message ?? "Active order could not be loaded.");
        return;
      }
      setTrackedOrder(data.order as TrackedOrder);
    } catch {
      setError("Network error while loading your order status.");
    } finally {
      setLoadingSavedOrder(false);
    }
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
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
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
      const nextOrder = data.order as TrackedOrder;
      setTrackedOrder(nextOrder);
      setSavedOrderNo(nextOrder.orderNumber);
      try {
        globalThis.localStorage.setItem(getStorageKey(token), nextOrder.orderNumber);
      } catch {
        // ignore storage errors
      }
      setCart({});
      setNotes("");
      setCartOpen(false);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  if (trackedOrder) {
    return (
      <OrderTrackerCard
        token={token}
        initialOrder={trackedOrder}
        tableLabel={tableLabel}
        onOrderMore={() => setTrackedOrder(null)}
      />
    );
  }

  return (
    <div className="space-y-4 pb-32">
      {/* Return-to-active-order banner */}
      {savedOrderNo && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary-soft px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-primary">Active order placed</p>
            <p className="truncate font-mono text-[11px] font-semibold text-foreground">
              {savedOrderNo}
            </p>
          </div>
          <button
            type="button"
            disabled={loadingSavedOrder}
            onClick={() => void openSavedOrderTracker()}
            className="btn-primary !h-8 shrink-0 !px-3 !text-xs"
          >
            {loadingSavedOrder ? "Loading..." : "Track Order"}
          </button>
        </div>
      )}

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

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Your name (optional)"
                maxLength={80}
                className="input-field !text-xs"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                type="tel"
                maxLength={20}
                className="input-field !text-xs"
              />
            </div>

            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note for kitchen (e.g. less spicy, no sugar)"
              className="input-field !text-xs"
            />

            <div className="space-y-1.5 rounded-2xl border border-border bg-background px-3.5 py-3 text-xs">
              <div className="flex justify-between text-muted tabular-nums">
                <span>Item total</span>
                <span>{formatINR(subtotalMinorUnits)}</span>
              </div>
              <div className="flex justify-between text-muted tabular-nums">
                <span>GST</span>
                <span>{formatINR(taxMinorUnits)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-extrabold text-foreground tabular-nums">
                <span>To pay</span>
                <span>{formatINR(grandTotalMinorUnits)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={placing}
              onClick={placeOrder}
              className="btn-primary w-full !py-3"
            >
              {placing && <Loader2 className="h-4 w-4 animate-spin" />}
              {placing
                ? "Sending to kitchen..."
                : `Place order · ${formatINR(grandTotalMinorUnits)}`}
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
                    {formatINR(grandTotalMinorUnits)}{" "}
                    <span className="text-[11px] font-normal text-white/60">incl. GST</span>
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
