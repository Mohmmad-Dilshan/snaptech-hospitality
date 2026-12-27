"use client";

import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, ImagePlus, MapPin, Save, Sparkles, UtensilsCrossed } from "lucide-react";
import { VenueSocialIcons } from "@/components/customer/venue-social-icons";
import { DishPhotoUploader } from "@/components/dashboard/dish-photo-uploader";
import { saveMenuBrandingAction } from "@/modules/menu/branding";

interface MenuBannerSettingsProps {
  readonly businessName: string;
  readonly outletName?: string | null;
  readonly initialBannerUrl: string | null;
  readonly initialLogoUrl: string | null;
  readonly initialPromoText: string | null;
  readonly initialInstagramUrl: string | null;
  readonly initialWhatsappNumber: string | null;
  readonly initialMapsUrl: string | null;
  readonly initialFacebookUrl: string | null;
}

export function MenuBannerSettings({
  businessName,
  outletName,
  initialBannerUrl,
  initialLogoUrl,
  initialPromoText,
  initialInstagramUrl,
  initialWhatsappNumber,
  initialMapsUrl,
  initialFacebookUrl,
}: MenuBannerSettingsProps) {
  const [open, setOpen] = useState(Boolean(!initialBannerUrl));
  const [bannerUrl, setBannerUrl] = useState(initialBannerUrl ?? "");
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl ?? "");
  const [promoText, setPromoText] = useState(initialPromoText ?? "");
  const [instagramUrl, setInstagramUrl] = useState(initialInstagramUrl ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsappNumber ?? "");
  const [mapsUrl, setMapsUrl] = useState(initialMapsUrl ?? "");
  const [facebookUrl, setFacebookUrl] = useState(initialFacebookUrl ?? "");
  const [busyUpload, setBusyUpload] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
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
    <section className="surface-panel overflow-hidden rounded-2xl">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-background/50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
            <ImagePlus className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground">
              Customer Menu Cover Banner, Offers &amp; Social Links
            </h2>
            <p className="truncate text-xs text-muted">
              {hasCover
                ? "Custom banner live — tap to edit photo, logo, promo strip, or social icons."
                : "Add your café/restaurant photo, promo line & Instagram/WhatsApp/Maps icons."}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-muted">
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <div className="space-y-5 border-t border-border p-5">
          {/* Live mini hero preview */}
          <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
            <div className="relative flex min-h-36 flex-col justify-end overflow-hidden bg-gradient-to-br from-[#0f3d2e] via-[#122620] to-[#1a1f1d] p-4 text-white">
              {hasCover && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerUrl}
                    alt="Venue banner preview"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />
                </>
              )}
              <div className="relative z-10 flex items-end gap-3">
                {hasLogo && (
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white/80 bg-white shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logoUrl} alt="Venue logo preview" className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur-xs">
                    <UtensilsCrossed className="h-2.5 w-2.5" />
                    <span>Main Menu</span>
                  </span>
                  <p className="mt-1 truncate text-lg font-extrabold leading-tight">
                    {businessName}
                  </p>
                  {outletName && (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/80">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>{outletName}</span>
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
            <div className="flex items-center justify-between gap-2 bg-background/60 px-4 py-2 text-[11px] font-medium text-muted">
              <span>Live preview</span>
              <VenueSocialIcons links={socialLinks} size="sm" />
            </div>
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

          <form
            className="space-y-4"
            action={(formData) => {
              startTransition(async () => {
                const res = await saveMenuBrandingAction(formData);
                setFeedback({ ok: res.ok, text: res.message });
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
                initialUrl={initialBannerUrl}
                onBusyChange={setBusyUpload}
                onUrlChange={setBannerUrl}
              />
              <DishPhotoUploader
                fieldName="logoUrl"
                inputId="venue-logo-input"
                label="Venue logo"
                hint="Square logo (PNG/JPG/WebP) · Shown over your banner"
                previewClassName="h-18 w-18"
                initialUrl={initialLogoUrl}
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
                Social Icons <span className="font-normal text-muted">(shown right inside your menu card — only filled links appear)</span>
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
                    placeholder="https://maps.google.com/..."
                    className="input-field bg-surface !py-2 !text-xs"
                  />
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

            <div className="flex justify-end border-t border-border pt-3">
              <button
                type="submit"
                disabled={saving || busyUpload}
                className="btn-primary !h-9 !px-4 !text-xs disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Saving..." : "Save Banner & Links"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
