"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Globe,
  Image as ImageIcon,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { calculateTaxMinorUnits, formatINR } from "@/lib/money";
import { buildOptimizedCloudinaryUrl } from "@/lib/storage/cloudinary-url";
import { CUSTOMER_COPY, type CustomerLang } from "@/lib/i18n/customer";
import { DietaryMark } from "@/components/shared/dietary-mark";
import { DishDetailModal } from "@/components/customer/dish-detail-modal";
import { QuickServiceBar } from "@/components/customer/quick-service-bar";
import { type TrackedOrder } from "@/components/customer/order-tracker-card";
import { MultiOrderTracker } from "@/components/customer/multi-order-tracker";
import { LoyaltyProgressCard } from "@/components/customer/loyalty-progress-card";
import {
  buildOrderedCategoryNames,
  groupItemsByCategory,
} from "@/modules/menu/categories";
import { computeDiscountInfo } from "@/modules/menu/offers";
import {
  normalizePhoneKey,
  type LoyaltyConfig,
} from "@/modules/crm/loyalty";
import {
  addTrackedOrderNumber,
  parseStoredOrderNumbers,
} from "@/modules/orders/tracked-orders";
import {
  findWaterBottleMenuItem,
  type WaterServiceConfig,
} from "@/modules/orders/water-service";

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  categoryName: string;
  categorySortOrder?: number;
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
  readonly venueName?: string;
  readonly googleReviewUrl?: string | null;
  readonly showQuickService?: boolean;
  readonly onlinePaymentsEnabled?: boolean;
  readonly orderingMode?: "dine_in" | "takeaway" | "view_only";
  readonly loyaltyConfig?: LoyaltyConfig;
  readonly waterConfig?: WaterServiceConfig;
  readonly tablePinRequired?: boolean;
}

function getGuestPhoneStorageKey(token: string): string {
  return `snaptech_guest_phone_${token.slice(0, 16)}`;
}

function getTablePinStorageKey(token: string): string {
  return `snaptech_table_pin_${token.slice(0, 16)}`;
}

function persistTablePin(token: string, pin: string): void {
  try {
    if (pin.length === 4) {
      globalThis.localStorage.setItem(getTablePinStorageKey(token), pin);
    } else {
      globalThis.localStorage.removeItem(getTablePinStorageKey(token));
    }
  } catch {
    // Ignore storage quota/privacy restrictions.
  }
}

function validateCartSubmission(args: {
  isViewOnly: boolean;
  isTakeaway: boolean;
  needPin: boolean;
  customerName: string;
  customerPhone: string;
  tablePin: string;
}): string | null {
  if (args.isViewOnly) {
    return "This menu link is view-only. Please scan a table QR to order.";
  }
  if (
    args.isTakeaway &&
    (args.customerName.trim().length < 2 || !normalizePhoneKey(args.customerPhone))
  ) {
    return "Please enter your name and a valid 10-digit mobile number for takeaway.";
  }
  if (args.needPin && !/^\d{4}$/.test(args.tablePin.replaceAll(/\D/g, ""))) {
    return "Please enter today's 4-digit Table PIN shown at the counter.";
  }
  return null;
}

function persistGuestPhone(token: string, phone: string): void {
  const clean = normalizePhoneKey(phone);
  if (!clean) return;
  try {
    globalThis.localStorage.setItem(getGuestPhoneStorageKey(token), clean);
  } catch {
    // Ignore storage quota/privacy restrictions.
  }
}

function OrderingModeNotice({
  mode,
  placement,
}: Readonly<{
  mode: "dine_in" | "takeaway" | "view_only";
  placement: "top" | "bottom";
}>) {
  if (mode === "dine_in") return null;
  if (mode === "view_only") {
    if (placement !== "bottom") return null;
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary-soft/70 px-4 py-3 text-center text-xs text-foreground">
        <p className="font-bold text-primary">
          Order only when you scan the table QR
        </p>
        <p className="mt-0.5 text-[11px] text-muted">
          You can browse all dishes &amp; offers here — scan a table QR at the venue to place your order.
        </p>
      </div>
    );
  }
  if (placement !== "top") return null;
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
      <strong className="font-bold">Takeaway / Remote Order:</strong> Name &amp; 10-digit mobile
      number are required at checkout so staff can confirm your order.
    </div>
  );
}

function getOrderStorageKey(token: string): string {
  return `snaptech_active_order_${token.slice(0, 16)}`;
}

function getOrdersStorageKey(token: string): string {
  return `snaptech_active_orders_${token.slice(0, 16)}`;
}

function persistOrderNumbers(token: string, orderNumbers: readonly string[]): void {
  try {
    if (orderNumbers.length === 0) {
      globalThis.localStorage.removeItem(getOrdersStorageKey(token));
    } else {
      globalThis.localStorage.setItem(
        getOrdersStorageKey(token),
        JSON.stringify(orderNumbers),
      );
    }
    globalThis.localStorage.removeItem(getOrderStorageKey(token));
  } catch {
    // Ignore storage quota/privacy restrictions.
  }
}

function getCartStorageKey(token: string): string {
  return `snaptech_cart_${token.slice(0, 16)}`;
}

function formatPriceShort(paise: number): string {
  return formatINR(paise).replace(".00", "");
}

function safeParseCart(raw: string | null): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 50) {
        clean[key] = value;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function persistCart(token: string, nextCart: Record<string, number>): void {
  try {
    if (Object.keys(nextCart).length === 0) {
      globalThis.localStorage.removeItem(getCartStorageKey(token));
    } else {
      globalThis.localStorage.setItem(getCartStorageKey(token), JSON.stringify(nextCart));
    }
  } catch {
    // Ignore storage quota/privacy restrictions.
  }
}

function QtyControl({
  item,
  qty,
  addLabel,
  onChange,
}: Readonly<{
  item: PublicMenuItem;
  qty: number;
  addLabel: string;
  onChange: (id: string, delta: number) => void;
}>) {
  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() => onChange(item.id, 1)}
        className="inline-flex h-9 items-center gap-1 rounded-xl border border-primary/30 bg-primary-soft px-3.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
      >
        <Plus className="h-3.5 w-3.5" />
        {addLabel}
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

function ActiveOrdersBanner({
  orderNumbers,
  loading,
  copy,
  onOpen,
}: Readonly<{
  orderNumbers: readonly string[];
  loading: boolean;
  copy: (typeof CUSTOMER_COPY)[CustomerLang];
  onOpen: () => void;
}>) {
  const count = orderNumbers.length;
  if (count === 0) return null;
  const title = count > 1 ? copy.ordersPlaced(count) : copy.activeOrderPlaced;
  const actionLabel = count > 1 ? copy.trackAllOrders(count) : copy.trackOrder;
  const subtitle = orderNumbers.slice(0, 3).join(" · ");
  const overflow = count > 3 ? ` +${count - 3}` : "";

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary-soft px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-bold text-primary">{title}</p>
        <p className="truncate font-mono text-[11px] font-semibold text-foreground">
          {subtitle}
          {overflow}
        </p>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={onOpen}
        className="btn-primary !h-8 shrink-0 !px-3 !text-xs"
      >
        {loading ? copy.sending : actionLabel}
      </button>
    </div>
  );
}

function getContactPlaceholders(
  isTakeaway: boolean,
  copy: (typeof CUSTOMER_COPY)[CustomerLang],
) {
  if (isTakeaway) {
    return {
      namePlaceholder: "Your name (required) *",
      phonePlaceholder: "10-digit mobile (required) *",
    };
  }
  return {
    namePlaceholder: copy.namePlaceholder,
    phonePlaceholder: copy.phonePlaceholder,
  };
}

function resolveWaterAddHandler(
  isViewOnly: boolean,
  onChangeQty: (id: string, delta: number) => void,
): ((itemId: string, qty: number) => void) | undefined {
  if (isViewOnly) return undefined;
  return (itemId, qty) => onChangeQty(itemId, qty);
}

function readSafeStorageItem(key: string): string | null {
  try {
    return globalThis.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function CustomerMenuCart({
  token,
  items,
  tableLabel,
  venueName,
  googleReviewUrl,
  showQuickService = false,
  onlinePaymentsEnabled = false,
  orderingMode = "dine_in",
  loyaltyConfig,
  waterConfig,
  tablePinRequired = false,
}: CustomerMenuCartProps) {
  const isViewOnly = orderingMode === "view_only";
  const isTakeaway = orderingMode === "takeaway";
  const matchedBottleItem = useMemo(
    () => findWaterBottleMenuItem(items),
    [items],
  );
  const needPin = Boolean(tablePinRequired && !isViewOnly && !isTakeaway);
  const [lang, setLang] = useState<CustomerLang>("en");
  const copy = CUSTOMER_COPY[lang];
  const { namePlaceholder, phonePlaceholder } = getContactPlaceholders(isTakeaway, copy);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<PublicMenuItem | null>(null);
  const [collapsedCategories, setCollapsedCategories] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const [cartOverride, setCartOverride] = useState<Record<string, number> | null>(null);
  const storedCartRaw = useSyncExternalStore(
    () => () => {},
    () => readSafeStorageItem(getCartStorageKey(token)),
    () => null,
  );
  const cart = useMemo(
    () => cartOverride ?? safeParseCart(storedCartRaw),
    [cartOverride, storedCartRaw],
  );

  const storedGuestPhone = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return globalThis.localStorage.getItem(getGuestPhoneStorageKey(token)) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const storedTablePin = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return globalThis.localStorage.getItem(getTablePinStorageKey(token)) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const [notes, setNotes] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phoneOverride, setPhoneOverride] = useState<string | null>(null);
  const [pinOverride, setPinOverride] = useState<string | null>(null);
  const customerPhone = phoneOverride ?? storedGuestPhone;
  const setCustomerPhone = (val: string) => setPhoneOverride(val);
  const tablePin = pinOverride ?? storedTablePin;
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedOrders, setTrackedOrders] = useState<TrackedOrder[]>([]);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [orderOverrideNos, setOrderOverrideNos] = useState<string[] | undefined>(undefined);
  const [loadingSavedOrder, setLoadingSavedOrder] = useState(false);

  const storedOrdersJson = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        const listRaw = globalThis.localStorage.getItem(getOrdersStorageKey(token));
        const legacyRaw = globalThis.localStorage.getItem(getOrderStorageKey(token));
        return JSON.stringify(parseStoredOrderNumbers(listRaw, legacyRaw));
      } catch {
        return "[]";
      }
    },
    () => "[]",
  );
  const storedOrderNumbers = useMemo<string[]>(() => {
    try {
      const parsed: unknown = JSON.parse(storedOrdersJson);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }, [storedOrdersJson]);
  const savedOrderNumbers = orderOverrideNos ?? storedOrderNumbers;

  const updateCart = (next: Record<string, number>) => {
    setCartOverride(next);
    persistCart(token, next);
  };

  const changeQty = (id: string, delta: number) => {
    const next = Math.max(0, Math.min(50, (cart[id] ?? 0) + delta));
    const copyCart = { ...cart };
    if (next === 0) {
      delete copyCart[id];
    } else {
      copyCart[id] = next;
    }
    updateCart(copyCart);
  };

  const orderedCategories = useMemo(
    () => buildOrderedCategoryNames(items),
    [items],
  );

  const featuredOrOfferItems = useMemo(
    () =>
      items.filter(
        (i) =>
          i.isFeatured ||
          computeDiscountInfo(i.basePriceMinorUnits, i.compareAtPriceMinorUnits).hasDiscount,
      ),
    [items],
  );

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

  const groupedItems = useMemo(
    () => groupItemsByCategory(filteredItems),
    [filteredItems],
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

  const cartItems = useMemo(
    () =>
      items
        .map((item) => ({ item, qty: cart[item.id] ?? 0 }))
        .filter((entry) => entry.qty > 0),
    [items, cart],
  );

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

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setVegOnly(false);
    setOffersOnly(false);
  };

  const openSavedOrderTracker = async () => {
    if (savedOrderNumbers.length === 0) return;
    setLoadingSavedOrder(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        token,
        orderNumbers: savedOrderNumbers.join(","),
      });
      const res = await fetch(`/api/customer/orders/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.orders)) {
        setError(data?.error?.message ?? "Active orders could not be loaded.");
        return;
      }
      const fetched = data.orders as TrackedOrder[];
      if (fetched.length === 0) {
        setOrderOverrideNos([]);
        persistOrderNumbers(token, []);
        setError("Active orders could not be found.");
        return;
      }
      const validNumbers = fetched.map((o) => o.orderNumber);
      setTrackedOrders(fetched);
      setOrderOverrideNos(validNumbers);
      persistOrderNumbers(token, validNumbers);
      setTrackerOpen(true);
    } catch {
      setError("Network error while loading your order status.");
    } finally {
      setLoadingSavedOrder(false);
    }
  };

  const fetchPreviousOrdersAfterCreate = async (
    nextOrder: TrackedOrder,
    previousNumbers: readonly string[],
  ) => {
    if (previousNumbers.length === 0) return;
    try {
      const qs = new URLSearchParams({
        token,
        orderNumbers: previousNumbers.join(","),
      });
      const res = await fetch(`/api/customer/orders/status?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.orders)) return;
      const older = (data.orders as TrackedOrder[]).filter(
        (o) => o.orderNumber !== nextOrder.orderNumber,
      );
      if (older.length > 0) {
        setTrackedOrders((current) => {
          const head =
            current.find((o) => o.orderNumber === nextOrder.orderNumber) ?? nextOrder;
          const seen = new Set<string>([head.orderNumber]);
          const merged: TrackedOrder[] = [head];
          for (const item of [...current, ...older]) {
            if (seen.has(item.orderNumber)) continue;
            seen.add(item.orderNumber);
            merged.push(item);
          }
          return merged;
        });
      }
    } catch {
      // Keep showing the newly placed order if background fetch fails.
    }
  };

  const placeOrder = async () => {
    setError(null);
    const validationErr = validateCartSubmission({
      isViewOnly,
      isTakeaway,
      needPin,
      customerName,
      customerPhone,
      tablePin,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }
    const cleanPin = tablePin.replaceAll(/\D/g, "");
    setPlacing(true);
    try {
      let randomPart: string;
      if (typeof globalThis.crypto?.randomUUID === "function") {
        randomPart = globalThis.crypto.randomUUID().replaceAll("-", "");
      } else {
        const bytes = new Uint8Array(12);
        globalThis.crypto.getRandomValues(bytes);
        randomPart = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      }
      const idempotencyKey = `ord_${randomPart}`;

      const payload = {
        token,
        idempotencyKey,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        tablePin: needPin ? cleanPin : undefined,
        notes: notes.trim() || undefined,
        items: cartItems.map(({ item, qty }) => ({
          menuItemId: item.id,
          quantity: qty,
        })),
      };

      const res = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.error?.code === "INVALID_TABLE_PIN") {
          setPinOverride("");
          persistTablePin(token, "");
        }
        setError(data?.error?.message ?? "Could not place your order.");
        return;
      }
      if (needPin && cleanPin.length === 4) {
        persistTablePin(token, cleanPin);
      }
      if (customerPhone.trim()) {
        persistGuestPhone(token, customerPhone);
      }
      const nextOrder = data.order as TrackedOrder;
      const previousNumbers = savedOrderNumbers.filter(
        (no) => no !== nextOrder.orderNumber,
      );
      const nextNumbers = addTrackedOrderNumber(
        savedOrderNumbers,
        nextOrder.orderNumber,
      );
      setOrderOverrideNos(nextNumbers);
      persistOrderNumbers(token, nextNumbers);

      const loadedSet = new Set(trackedOrders.map((o) => o.orderNumber));
      const nextList = [
        nextOrder,
        ...trackedOrders.filter((o) => o.orderNumber !== nextOrder.orderNumber),
      ];
      setTrackedOrders(nextList);
      setTrackerOpen(true);

      const missingOlder = previousNumbers.filter((no) => !loadedSet.has(no));
      if (missingOlder.length > 0) {
        void fetchPreviousOrdersAfterCreate(nextOrder, missingOlder);
      }

      updateCart({});
      setNotes("");
      setCartOpen(false);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  const langToggle = (
    <div className="flex items-center justify-end">
      <button
        type="button"
        onClick={() => setLang((prev) => (prev === "en" ? "hi" : "en"))}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-bold text-foreground shadow-xs hover:border-primary/40 hover:text-primary"
      >
        <Globe className="h-3.5 w-3.5 text-primary" />
        <span>{lang === "en" ? "हिंदी में देखें" : "Switch to English"}</span>
      </button>
    </div>
  );

  if (trackerOpen && trackedOrders.length > 0) {
    return (
      <div className="space-y-3">
        {langToggle}
        <MultiOrderTracker
          token={token}
          orders={trackedOrders}
          orderNumbers={savedOrderNumbers}
          tableLabel={tableLabel}
          venueName={venueName}
          googleReviewUrl={googleReviewUrl}
          lang={lang}
          onlinePaymentsEnabled={onlinePaymentsEnabled}
          onOrdersSynced={(nextOrders) => {
            setTrackedOrders(nextOrders);
          }}
          onOrderMore={() => setTrackerOpen(false)}
        />
      </div>
    );
  }

  const hasActiveFilters =
    Boolean(search.trim()) || category !== "All" || vegOnly || offersOnly;

  return (
    <div className="space-y-4 pb-32">
      {/* Optional quick service bar */}
      {showQuickService && (
        <QuickServiceBar
          token={token}
          lang={lang}
          waterConfig={waterConfig}
          matchedBottleItem={matchedBottleItem}
          onAddBottleToCart={resolveWaterAddHandler(isViewOnly, changeQty)}
        />
      )}

      {/* Instagram bio / takeaway mode notice */}
      <OrderingModeNotice mode={orderingMode} placement="top" />

      {/* Customer Loyalty Milestone Tracker (only when enabled by business) */}
      {loyaltyConfig?.enabled && (
        <LoyaltyProgressCard
          token={token}
          config={loyaltyConfig}
          savedPhone={storedGuestPhone}
          onPhoneSaved={(phone) => {
            persistGuestPhone(token, phone);
            setPhoneOverride(phone);
          }}
        />
      )}

      {/* Return-to-active-orders banner */}
      {!isViewOnly && (
        <ActiveOrdersBanner
          orderNumbers={savedOrderNumbers}
          loading={loadingSavedOrder}
          copy={copy}
          onOpen={() => void openSavedOrderTracker()}
        />
      )}

      {/* Today's Offers & Specials Strip */}
      {featuredOrOfferItems.length > 0 && !search.trim() && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-1.5 px-0.5 text-xs font-extrabold uppercase tracking-wider text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {copy.specialsTitle}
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
                  <button
                    type="button"
                    onClick={() => setSelectedDish(item)}
                    className="relative block h-28 w-full bg-surface-subtle text-left"
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={buildOptimizedCloudinaryUrl(item.imageUrl)}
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
                  </button>
                  <div className="space-y-2 p-3">
                    <button
                      type="button"
                      onClick={() => setSelectedDish(item)}
                      className="flex w-full min-w-0 items-center gap-1.5 text-left"
                    >
                      <DietaryMark type={item.dietaryType} />
                      <h3 className="truncate text-xs font-bold text-foreground">{item.name}</h3>
                    </button>
                    <div className="flex items-center justify-between gap-2">
                      <div className="leading-tight tabular-nums">
                        <div className="text-sm font-extrabold text-foreground">
                          {formatPriceShort(item.basePriceMinorUnits)}
                        </div>
                        {discount.hasDiscount && item.compareAtPriceMinorUnits != null && (
                          <div className="text-[10px] text-muted line-through">
                            {formatPriceShort(item.compareAtPriceMinorUnits)}
                          </div>
                        )}
                      </div>
                      {!isViewOnly && (qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          className="rounded-lg bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                        >
                          + {copy.add}
                        </button>
                      ) : (
                        <span className="rounded-lg bg-primary px-2 py-1 text-[11px] font-bold text-white tabular-nums">
                          {copy.inCart(qty)}
                        </span>
                      ))}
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
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="input-field !pl-10"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly((prev) => !prev)}
            aria-pressed={vegOnly}
            className={`inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
              vegOnly
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            <DietaryMark type="veg" />
            <span>{copy.veg}</span>
          </button>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "en" ? "hi" : "en"))}
            aria-label={lang === "en" ? "Switch menu to Hindi" : "Switch menu to English"}
            title={lang === "en" ? "हिंदी में देखें" : "Switch to English"}
            className="inline-flex h-[42px] min-w-[62px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-surface px-3 text-xs font-bold leading-none text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>{lang === "en" ? "हिं" : "EN"}</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {hasAnyOffer && (
            <button
              type="button"
              onClick={() => setOffersOnly((prev) => !prev)}
              aria-pressed={offersOnly}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                offersOnly
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              <Tag className="h-3 w-3" />
              {copy.offers}
            </button>
          )}
          {orderedCategories.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setCategory("All")}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  category === "All"
                    ? "bg-foreground text-white"
                    : "border border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {copy.all} · {items.length}
              </button>
              {orderedCategories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    category === cat.name
                      ? "bg-foreground text-white"
                      : "border border-border bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  {cat.name} · {cat.count}
                </button>
              ))}
            </>
          )}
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
        <div className="surface-panel space-y-3 rounded-2xl p-8 text-center">
          <p className="text-sm text-muted">
            {items.length === 0 ? copy.menuComingSoon : copy.noMatches}
          </p>
          {hasActiveFilters && items.length > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-secondary !h-9 !px-4 !text-xs"
            >
              {copy.clearFilters}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {groupedItems.map((group) => {
            const isCollapsed =
              collapsedCategories.has(group.name) &&
              !search.trim() &&
              category === "All";
            return (
              <section key={group.name} className="space-y-3">
                <button
                  type="button"
                  onClick={() => toggleCategoryCollapse(group.name)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface px-3.5 py-2.5 text-left shadow-2xs transition-colors hover:border-border-strong"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold tracking-tight text-foreground">
                      {group.name}
                    </h2>
                    <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-bold text-muted tabular-nums">
                      {group.items.length}
                    </span>
                  </div>
                  {isCollapsed ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                  ) : (
                    <ChevronUp className="h-4 w-4 shrink-0 text-muted" />
                  )}
                </button>

                {!isCollapsed && (
                  <div className="space-y-3">
                    {group.items.map((item) => {
                      const qty = cart[item.id] ?? 0;
                      const discount = computeDiscountInfo(
                        item.basePriceMinorUnits,
                        item.compareAtPriceMinorUnits,
                      );
                      return (
                        <div
                          key={item.id}
                          className="flex min-w-0 items-start gap-3.5 rounded-2xl border border-border bg-surface p-3.5 shadow-xs transition-colors hover:border-border-strong"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedDish(item)}
                            className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle"
                          >
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={buildOptimizedCloudinaryUrl(item.imageUrl)}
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
                          </button>

                          <div className="flex min-h-24 min-w-0 flex-1 flex-col justify-between">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(item)}
                              className="w-full min-w-0 text-left"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                <DietaryMark type={item.dietaryType} />
                                <h3 className="max-w-full truncate text-[15px] font-bold text-foreground">
                                  {item.name}
                                </h3>
                                {item.badgeLabel && (
                                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                    {item.badgeLabel}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
                                <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums">
                                  <Clock className="h-3 w-3" />~{item.prepTimeMinutes} min
                                </span>
                              </p>
                              {item.description && (
                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                                  {item.description}
                                </p>
                              )}
                            </button>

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
                                      {copy.saveChip(formatPriceShort(discount.savingsMinorUnits))}
                                    </span>
                                  </>
                                )}
                              </div>

                              {!isViewOnly && (
                                <QtyControl
                                  item={item}
                                  qty={qty}
                                  addLabel={copy.add}
                                  onChange={changeQty}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <OrderingModeNotice mode={orderingMode} placement="bottom" />

      {/* Dish Quick-View Detail Sheet */}
      {selectedDish && (
        <DishDetailModal
          item={selectedDish}
          qty={cart[selectedDish.id] ?? 0}
          lang={lang}
          viewOnly={isViewOnly}
          onClose={() => setSelectedDish(null)}
          onChangeQty={changeQty}
        />
      )}

      {/* Expandable Cart Sheet */}
      {!isViewOnly && totalCount > 0 && cartOpen && (
        <dialog
          open
          aria-modal="true"
          aria-label={copy.yourOrder}
          className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none items-end justify-center border-0 bg-black/45 p-0 backdrop-blur-[2px]"
        >
          <div className="max-h-[92dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-3xl border border-border bg-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold text-foreground">{copy.yourOrder}</h2>
                <p className="text-xs text-muted">
                  {copy.itemsLabel(totalCount)}
                  {tableLabel ? ` · ${tableLabel}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateCart({});
                    setCartOpen(false);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-border px-2.5 text-[11px] font-semibold text-muted hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy.clearCart}
                </button>
                <button
                  type="button"
                  aria-label={copy.close}
                  onClick={() => setCartOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {totalSavingsMinorUnits > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 tabular-nums">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                {copy.savingBanner(formatPriceShort(totalSavingsMinorUnits))}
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
                placeholder={namePlaceholder}
                required={isTakeaway}
                maxLength={80}
                className="input-field !text-xs"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={phonePlaceholder}
                required={isTakeaway}
                type="tel"
                maxLength={20}
                className="input-field !text-xs"
              />
            </div>

            {needPin && (
              <div className="rounded-2xl border border-primary/25 bg-primary-soft/60 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="checkout-table-pin"
                    className="text-xs font-bold text-primary"
                  >
                    Today&apos;s 4-Digit Table PIN *
                  </label>
                  <span className="text-[10px] font-medium text-muted">Ask staff at counter</span>
                </div>
                <input
                  id="checkout-table-pin"
                  value={tablePin}
                  onChange={(e) =>
                    setPinOverride(e.target.value.replaceAll(/\D/g, "").slice(0, 4))
                  }
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Enter 4-digit PIN (e.g. 4829)"
                  className="input-field !bg-surface !text-center font-mono !text-sm !font-extrabold tracking-[0.35em]"
                />
              </div>
            )}

            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={copy.notePlaceholder}
              className="input-field !text-xs"
            />

            <div className="space-y-1.5 rounded-2xl border border-border bg-background px-3.5 py-3 text-xs">
              <div className="flex justify-between text-muted tabular-nums">
                <span>{copy.itemTotal}</span>
                <span>{formatINR(subtotalMinorUnits)}</span>
              </div>
              <div className="flex justify-between text-muted tabular-nums">
                <span>{copy.gst}</span>
                <span>{formatINR(taxMinorUnits)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-extrabold text-foreground tabular-nums">
                <span>{copy.toPay}</span>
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
                ? copy.sendingToKitchen
                : `${copy.placeOrder} · ${formatINR(grandTotalMinorUnits)}`}
            </button>
          </div>
        </dialog>
      )}

      {/* Sticky Bottom Checkout Bar */}
      {!isViewOnly && totalCount > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
          <div className="mx-auto max-w-xl overflow-hidden rounded-2xl bg-admin-bg text-white shadow-2xl">
            {totalSavingsMinorUnits > 0 && (
              <div className="bg-emerald-600 px-4 py-1 text-center text-[11px] font-bold text-white tabular-nums">
                {copy.savingBanner(formatPriceShort(totalSavingsMinorUnits))}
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
                    {copy.itemsLabel(totalCount)} · {copy.viewCart}
                    <ChevronUp className="h-3.5 w-3.5" />
                  </p>
                  <p className="text-base font-extrabold tabular-nums">
                    {formatINR(grandTotalMinorUnits)}{" "}
                    <span className="text-[11px] font-normal text-white/60">{copy.inclGst}</span>
                  </p>
                </div>
              </button>
              <button
                type="button"
                disabled={placing}
                onClick={() => setCartOpen(true)}
                className="shrink-0 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-primary-dark"
              >
                {copy.checkout}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
