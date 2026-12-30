"use client";

import { useState } from "react";
import { ImagePlus, Layers, PackagePlus, Pencil, Sparkles, UtensilsCrossed } from "lucide-react";
import { VenueSocialIcons } from "@/components/customer/venue-social-icons";
import {
  MenuBannerSettings,
  type MenuBrandingValues,
} from "@/components/dashboard/menu-banner-settings";
import {
  MenuBuilder,
  type LiveMenuItemRow,
} from "@/components/dashboard/menu-builder";
import { MenuCategoryManager } from "@/components/dashboard/menu-category-manager";
import { MenuComboManager } from "@/components/dashboard/menu-combo-manager";
import type { MenuCategorySummary } from "@/modules/menu/categories";
import { isComboMenuItem } from "@/modules/menu/combos";

interface MenuWorkspaceProps {
  readonly businessName: string;
  readonly outletName?: string | null;
  readonly initialBranding: MenuBrandingValues;
  readonly items: LiveMenuItemRow[];
  readonly categories: readonly MenuCategorySummary[];
}

export function MenuWorkspace({
  businessName,
  outletName,
  initialBranding,
  items,
  categories,
}: MenuWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"items" | "combos" | "categories" | "banner">("items");
  const [branding, setBranding] = useState<MenuBrandingValues>(initialBranding);
  const [toast, setToast] = useState<string | null>(null);
  const comboCount = items.filter(isComboMenuItem).length;

  const handleBannerSaved = (next: MenuBrandingValues, message: string) => {
    setBranding(next);
    setToast(message);
    setActiveTab("items");
  };

  return (
    <div className="space-y-4">
      {/* Crisp SaaS segmented tabs — Menu Items is ALWAYS default */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Menu workspace sections"
          className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-border bg-surface p-1 shadow-2xs sm:inline-flex sm:w-auto sm:gap-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "items"}
            onClick={() => setActiveTab("items")}
            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:px-4 ${
              activeTab === "items"
                ? "bg-primary text-white shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5 shrink-0" />
            <span>Menu Items</span>
            <span
              className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                activeTab === "items" ? "bg-white/20 text-white" : "bg-surface-subtle text-muted"
              }`}
            >
              {items.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "combos"}
            onClick={() => {
              setToast(null);
              setActiveTab("combos");
            }}
            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:px-4 ${
              activeTab === "combos"
                ? "bg-primary text-white shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            <PackagePlus className="h-3.5 w-3.5 shrink-0" />
            <span>Combos</span>
            <span
              className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                activeTab === "combos" ? "bg-white/20 text-white" : "bg-surface-subtle text-muted"
              }`}
            >
              {comboCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "categories"}
            onClick={() => {
              setToast(null);
              setActiveTab("categories");
            }}
            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:px-4 ${
              activeTab === "categories"
                ? "bg-primary text-white shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span>Categories</span>
            <span
              className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                activeTab === "categories" ? "bg-white/20 text-white" : "bg-surface-subtle text-muted"
              }`}
            >
              {categories.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "banner"}
            onClick={() => {
              setToast(null);
              setActiveTab("banner");
            }}
            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:px-4 ${
              activeTab === "banner"
                ? "bg-primary text-white shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5 shrink-0" />
            <span>Banner &amp; Socials</span>
          </button>
        </div>
      </div>

      {toast && activeTab === "items" && (
        <output className="flex items-center justify-between gap-3 rounded-xl border border-success/25 bg-success/10 px-4 py-2.5 text-xs font-semibold text-success">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[11px] font-bold underline underline-offset-2"
          >
            Dismiss
          </button>
        </output>
      )}

      {activeTab === "items" && (
        <div className="space-y-4">
          {/* Ultra-compact 1-line branding summary bar (~60px) so Add Dish stays front & center */}
          <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {branding.bannerUrl ? (
                <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={branding.bannerUrl}
                    alt="Current menu banner"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <ImagePlus className="h-4 w-4" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-foreground">
                  {branding.bannerUrl ? "Cover banner live on QR menu" : "Default menu banner active"}
                </p>
                {branding.promoText ? (
                  <p className="flex items-center gap-1 truncate text-[11px] font-medium text-primary">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="truncate">{branding.promoText}</span>
                  </p>
                ) : (
                  <p className="truncate text-[11px] text-muted">
                    Add your café photo, offer strip &amp; social links anytime.
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <VenueSocialIcons
                links={{
                  instagramUrl: branding.instagramUrl,
                  whatsappNumber: branding.whatsappNumber,
                  mapsUrl: branding.mapsUrl,
                  facebookUrl: branding.facebookUrl,
                }}
                size="sm"
              />
              <button
                type="button"
                onClick={() => setActiveTab("banner")}
                className="btn-secondary !h-8 !px-3 !text-xs"
              >
                <Pencil className="h-3 w-3" />
                <span>Edit Banner</span>
              </button>
            </div>
          </div>

          <MenuBuilder
            items={items}
            extraCategories={categories.map((c) => c.name)}
          />
        </div>
      )}

      {activeTab === "combos" && <MenuComboManager items={items} />}

      {activeTab === "categories" && (
        <MenuCategoryManager categories={categories} />
      )}

      {activeTab === "banner" && (
        <MenuBannerSettings
          businessName={businessName}
          outletName={outletName}
          initialValues={branding}
          onCancel={() => setActiveTab("items")}
          onSaved={handleBannerSaved}
        />
      )}
    </div>
  );
}
