"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, MapPin, Save, Sparkles, UtensilsCrossed } from "lucide-react";
import { VenueSocialIcons } from "@/components/customer/venue-social-icons";
import { DishPhotoUploader } from "@/components/dashboard/dish-photo-uploader";
import { saveMenuBrandingAction } from "@/modules/menu/branding";

export interface MenuBrandingValues {
  bannerUrl: string | null;
  logoUrl: string | null;
  promoText: string | null;
  instagramUrl: string | null;
  whatsappNumber: string | null;
  mapsUrl: string | null;
  facebookUrl: string | null;
}

interface MenuBannerSettingsProps {
  readonly businessName: string;
  readonly outletName?: string | null;
  readonly initialValues: MenuBrandingValues;
  readonly onCancel: () => void;
  readonly onSaved: (next: MenuBrandingValues, message: string) => void;
}

export function MenuBannerSettings({
  businessName,
  outletName,
  initialValues,
  onCancel,
  onSaved,
}: MenuBannerSettingsProps) {
  const [bannerUrl, setBannerUrl] = useState(initialValues.bannerUrl ?? "");
  const [logoUrl, setLogoUrl] = useState(initialValues.logoUrl ?? "");
  const [promoText, setPromoText] = useState(initialValues.promoText ?? "");
  const [instagramUrl, setInstagramUrl] = useState(initialValues.instagramUrl ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(initialValues.whatsappNumber ?? "");
  const [mapsUrl, setMapsUrl] = useState(initialValues.mapsUrl ?? "");
  const [facebookUrl, setFacebookUrl] = useState(initialValues.facebookUrl ?? "");
  const [busyUpload, setBusyUpload] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startTransition] = useTransition();

  const hasCover = Boolean(bannerUrl.trim());
  const hasLogo = Boolean(logoUrl.trim());
  const socialLinks = {
    instagramUrl,
    whatsappNumber,
    mapsUrl,
    facebookUrl,
  };

  return (
    <section className="surface-panel space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-bold text-foreground">Cover Banner, Offers &amp; Socials</h2>
          <p className="text-xs text-muted">
            Customize the top card customers see when they scan your QR code. Saves automatically return to Menu Items.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="btn-secondary !h-9 !px-3.5 !text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Menu Items</span>
        </button>
      </div>

      {/* Live mini hero preview matching exact /customer layout */}
      <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        <div
          className={`relative flex flex-col justify-end overflow-hidden bg-gradient-to-br from-[#0b2545] via-[#0d3268] to-[#0a192f] px-4 text-white ${
            hasCover ? "min-h-40 pb-4 pt-12" : "py-4"
          }`}
        >
          {hasCover && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerUrl}
                alt="Venue banner preview"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />
            </>
          )}
          <span className="absolute right-3 top-3 z-10 rounded-full border border-white/25 bg-black/35 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/95 backdrop-blur-xs">
            Live Menu
          </span>
          <div className="relative z-10 flex items-end gap-3">
            {hasLogo && (
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white/85 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoUrl} alt="Venue logo preview" className="h-full w-full object-cover" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="break-words text-lg font-extrabold leading-tight">
                {businessName}
              </p>
              {outletName && (
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/85">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{outletName}</span>
                </p>
              )}
            </div>
          </div>
        </div>
        {promoText.trim() && (
          <div className="flex items-center gap-1.5 border-t border-primary/15 bg-primary-soft px-4 py-2 text-[11px] font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{promoText.trim()}</span>
          </div>
        )}
        <div className="space-y-2 bg-background/60 px-4 py-2.5 text-[11px] font-medium text-muted">
          <p>Live preview</p>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <VenueSocialIcons links={socialLinks} size="sm" />
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-white shadow-xs">
              <UtensilsCrossed className="h-2.5 w-2.5 shrink-0" />
              <span>Main Menu</span>
            </span>
          </div>
        </div>
      </div>

      {error && (
        <output className="block rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5 text-xs font-semibold text-danger">
          {error}
        </output>
      )}

      <form
        className="space-y-4"
        action={(formData) => {
          setError(null);
          startTransition(async () => {
            const res = await saveMenuBrandingAction(formData);
            if (!res.ok) {
              setError(res.message);
              return;
            }
            onSaved(
              {
                bannerUrl: bannerUrl.trim() || null,
                logoUrl: logoUrl.trim() || null,
                promoText: promoText.trim() || null,
                instagramUrl: instagramUrl.trim() || null,
                whatsappNumber: whatsappNumber.trim() || null,
                mapsUrl: mapsUrl.trim() || null,
                facebookUrl: facebookUrl.trim() || null,
              },
              res.message,
            );
          });
        }}
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <DishPhotoUploader
            fieldName="bannerUrl"
            inputId="venue-banner-input"
            label="Cover banner photo"
            hint="Wide landscape photo works best (e.g. 1200×600) · Max 5 MB"
            previewClassName="h-18 w-32"
            initialUrl={initialValues.bannerUrl}
            onBusyChange={setBusyUpload}
            onUrlChange={setBannerUrl}
          />
          <DishPhotoUploader
            fieldName="logoUrl"
            inputId="venue-logo-input"
            label="Venue logo"
            hint="Square logo (PNG/JPG/WebP) · Shown over your banner"
            previewClassName="h-18 w-18"
            initialUrl={initialValues.logoUrl}
            onBusyChange={setBusyUpload}
            onUrlChange={setLogoUrl}
          />
        </div>

        <label className="block space-y-1.5 text-xs font-semibold text-foreground">
          <span>Promo / offer strip text (optional)</span>
          <input
            name="promoBannerText"
            maxLength={120}
            value={promoText}
            onChange={(e) => setPromoText(e.target.value)}
            placeholder="e.g. Flat 20% OFF on Coffees Today · Free Dessert above ₹699!"
            className="input-field"
          />
        </label>

        <div className="space-y-2.5 rounded-xl border border-border bg-background/50 p-4">
          <p className="text-xs font-bold text-foreground">
            Social Icons{" "}
            <span className="font-normal text-muted">
              (only filled links appear on your QR menu)
            </span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Instagram URL</span>
              <input
                name="instagramUrl"
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/yourcafe"
                className="input-field bg-surface !py-2 !text-xs"
              />
            </label>
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>WhatsApp Number</span>
              <input
                name="whatsappNumber"
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="e.g. 9876543210"
                className="input-field bg-surface !py-2 !text-xs"
              />
            </label>
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Google Maps / Review Link</span>
              <input
                name="mapsUrl"
                type="url"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://g.page/r/.../review or https://maps.google.com/..."
                className="input-field bg-surface !py-2 !text-xs"
              />
              <span className="block text-[10px] font-normal text-muted">
                Enables the 1-click Google Review Assistant on all QR menus.
              </span>
            </label>
            <label className="block space-y-1 text-[11px] font-semibold text-muted">
              <span>Facebook URL</span>
              <input
                name="facebookUrl"
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="https://facebook.com/yourcafe"
                className="input-field bg-surface !py-2 !text-xs"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary !h-9 !px-4 !text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || busyUpload}
            className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Save & Return to Menu"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
