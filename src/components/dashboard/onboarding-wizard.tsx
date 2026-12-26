"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Check,
  ChefHat,
  Coffee,
  Croissant,
  Loader2,
  Palmtree,
  UtensilsCrossed,
} from "lucide-react";
import { BUSINESS_TYPES, type BusinessType } from "@/config/app";
import {
  generateOrganizationSlug,
  ONBOARDING_STEPS,
} from "@/modules/organizations/onboarding";
import {
  createOutletSchema,
  onboardingOrgSchema,
} from "@/lib/validation/schemas";
import { completeOnboardingAction } from "@/modules/organizations/actions";

const BUSINESS_META: Record<
  BusinessType,
  { label: string; hint: string; icon: typeof Coffee }
> = {
  cafe: { label: "Cafe", hint: "Beverages, quick bites, counter & table QR", icon: Coffee },
  restaurant: { label: "Restaurant", hint: "Dine-in floors, KDS tickets & GST billing", icon: UtensilsCrossed },
  hotel: { label: "Hotel", hint: "Room QR portal, dining & guest requests", icon: BedDouble },
  cloud_kitchen: { label: "Cloud Kitchen", hint: "Fast prep queue & menu catalog", icon: ChefHat },
  bakery: { label: "Bakery", hint: "Fresh items, counter orders & billing", icon: Croissant },
  resort: { label: "Resort", hint: "Multi-outlet dining & room service", icon: Palmtree },
};

export function OnboardingWizard() {
  const [step, setStep] = useState(1);
  const [businessType, setBusinessType] = useState<BusinessType>("cafe");
  const [orgName, setOrgName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [gstin, setGstin] = useState("");
  const [outletName, setOutletName] = useState("");
  const [outletCode, setOutletCode] = useState("MAIN-01");
  const [outletAddress, setOutletAddress] = useState("");
  const [outletCity, setOutletCity] = useState("");
  const [outletState, setOutletState] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const handleComplete = async () => {
    setError(null);
    setSaveMessage(null);
    setSubmitting(true);
    try {
      const result = await completeOnboardingAction({
        orgName,
        businessType,
        businessEmail,
        contactPhone,
        gstin,
        outletName,
        outletCode,
        outletAddress,
        outletCity,
        outletState,
      });
      setSaveMessage({ ok: result.ok, text: result.message });
    } catch {
      setSaveMessage({ ok: false, text: "Unexpected error while saving workspace." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 2) {
      const result = onboardingOrgSchema.safeParse({
        name: orgName,
        businessType,
        businessEmail,
        contactPhone,
        gstin,
      });
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Check organization details.");
        return;
      }
    }
    if (step === 3) {
      const result = createOutletSchema.safeParse({
        name: outletName,
        code: outletCode,
        address: outletAddress,
        city: outletCity,
        state: outletState,
      });
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? "Check outlet details.");
        return;
      }
    }
    setStep((prev) => Math.min(ONBOARDING_STEPS.length, prev + 1));
  };

  return (
    <div className="space-y-6">
      <ol className="grid gap-3 sm:grid-cols-4">
        {ONBOARDING_STEPS.map((item) => {
          const active = item.step === step;
          const completed = item.step < step;
          return (
            <li
              key={item.key}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition-colors ${
                active
                  ? "border-primary bg-primary-soft/60"
                  : completed
                    ? "border-success/30 bg-surface"
                    : "border-border bg-surface/70"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  active
                    ? "bg-primary text-white"
                    : completed
                      ? "bg-success text-white"
                      : "bg-surface-subtle text-muted"
                }`}
              >
                {completed ? <Check className="h-3.5 w-3.5" /> : item.step}
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Step {item.step}
                </div>
                <div className="truncate text-xs font-semibold text-foreground">{item.title}</div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="surface-panel rounded-2xl p-6 sm:p-8">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger"
          >
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                What kind of business are you running?
              </h2>
              <p className="mt-1 text-sm text-muted">
                We tailor your navigation and operational workflows automatically.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {BUSINESS_TYPES.map((type) => {
                const meta = BUSINESS_META[type];
                const Icon = meta.icon;
                const selected = businessType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setBusinessType(type)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                      selected
                        ? "border-primary bg-primary-soft/60 ring-1 ring-primary/20"
                        : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle/40"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        selected ? "bg-primary text-white" : "bg-surface-subtle text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-foreground">{meta.label}</span>
                    <span className="mt-1 text-xs leading-relaxed text-muted">{meta.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Organization profile
              </h2>
              <p className="mt-1 text-sm text-muted">
                Your isolated workspace name and contact details.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="org-name" className="block text-xs font-semibold text-foreground">
                  Business name
                </label>
                <input
                  id="org-name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Brew & Craft Cafe"
                  className="input-field mt-1.5"
                />
                {orgName && (
                  <p className="mt-1.5 text-xs text-muted">
                    Workspace slug:{" "}
                    <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                      {generateOrganizationSlug(orgName)}
                    </code>
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="org-email" className="block text-xs font-semibold text-foreground">
                  Business email
                </label>
                <input
                  id="org-email"
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="hello@business.in"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="org-phone" className="block text-xs font-semibold text-foreground">
                  Contact number
                </label>
                <input
                  id="org-phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-field mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="org-gstin" className="block text-xs font-semibold text-foreground">
                  GSTIN <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="org-gstin"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="15-character GSTIN"
                  className="input-field mt-1.5 font-mono uppercase"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">First outlet</h2>
              <p className="mt-1 text-sm text-muted">
                You can add more branches later from your workspace.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="out-name" className="block text-xs font-semibold text-foreground">
                  Outlet name
                </label>
                <input
                  id="out-name"
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  placeholder="Main Branch"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="out-code" className="block text-xs font-semibold text-foreground">
                  Outlet code
                </label>
                <input
                  id="out-code"
                  value={outletCode}
                  onChange={(e) => setOutletCode(e.target.value.toUpperCase())}
                  placeholder="MAIN-01"
                  className="input-field mt-1.5 font-mono uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="out-addr" className="block text-xs font-semibold text-foreground">
                  Address
                </label>
                <input
                  id="out-addr"
                  value={outletAddress}
                  onChange={(e) => setOutletAddress(e.target.value)}
                  placeholder="Street address"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="out-city" className="block text-xs font-semibold text-foreground">
                  City
                </label>
                <input
                  id="out-city"
                  value={outletCity}
                  onChange={(e) => setOutletCity(e.target.value)}
                  placeholder="City"
                  className="input-field mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="out-state" className="block text-xs font-semibold text-foreground">
                  State
                </label>
                <input
                  id="out-state"
                  value={outletState}
                  onChange={(e) => setOutletState(e.target.value)}
                  placeholder="State"
                  className="input-field mt-1.5"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Review workspace details
              </h2>
              <p className="mt-1 text-sm text-muted">
                Confirm your setup before launching your workspace.
              </p>
            </div>
            <dl className="grid gap-4 rounded-2xl border border-border bg-background p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted">Business type</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {BUSINESS_META[businessType].label}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Organization</dt>
                <dd className="mt-0.5 font-semibold text-foreground">{orgName || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Email</dt>
                <dd className="mt-0.5 font-semibold text-foreground">{businessEmail || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Phone</dt>
                <dd className="mt-0.5 font-semibold text-foreground">{contactPhone || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">First outlet</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {outletName ? `${outletName} (${outletCode})` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Location</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {[outletCity, outletState].filter(Boolean).join(", ") || "—"}
                </dd>
              </div>
            </dl>
            {saveMessage && (
              <div
                role="alert"
                className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                  saveMessage.ok
                    ? "border-success/25 bg-success/10 text-success"
                    : "border-warning/30 bg-warning/10 text-foreground"
                }`}
              >
                {saveMessage.text}
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError(null);
              setStep((prev) => Math.max(1, prev - 1));
            }}
            className="btn-secondary disabled:opacity-40"
          >
            Back
          </button>

          {step < ONBOARDING_STEPS.length ? (
            <button type="button" onClick={handleNext} className="btn-primary">
              Continue
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleComplete}
                className="btn-primary"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? "Creating..." : "Create workspace"}
              </button>
              <Link href="/dashboard" className="btn-secondary">
                Open dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
