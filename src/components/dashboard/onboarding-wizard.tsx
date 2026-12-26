"use client";

import { useState } from "react";
import Link from "next/link";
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

const BUSINESS_LABELS: Record<BusinessType, string> = {
  cafe: "Cafe",
  restaurant: "Restaurant",
  hotel: "Hotel",
  cloud_kitchen: "Cloud Kitchen",
  bakery: "Bakery",
  resort: "Resort",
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
    <div className="space-y-8">
      <ol className="grid gap-3 sm:grid-cols-4">
        {ONBOARDING_STEPS.map((item) => {
          const active = item.step === step;
          const completed = item.step < step;
          return (
            <li
              key={item.key}
              className={`rounded-lg border px-4 py-3 text-sm ${
                active
                  ? "border-primary bg-primary/5"
                  : completed
                    ? "border-success/40 bg-success/5"
                    : "border-border bg-surface"
              }`}
            >
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">
                Step {item.step}
              </div>
              <div className="mt-0.5 font-medium text-foreground">{item.title}</div>
            </li>
          );
        })}
      </ol>

      <div className="glass-panel rounded-2xl p-6">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Select your business type</h2>
            <p className="text-sm text-muted">
              Modules will adapt automatically based on your hospitality category.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {BUSINESS_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setBusinessType(type)}
                  className={`rounded-lg border px-4 py-4 text-left text-sm font-medium transition-colors ${
                    businessType === type
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border bg-background text-foreground hover:border-primary/40"
                  }`}
                >
                  {BUSINESS_LABELS[type]}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Organization profile</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-foreground">Business name</label>
                <input
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Brew & Craft Cafe"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
                {orgName && (
                  <p className="mt-1 text-xs text-muted">
                    Workspace slug: <code>{generateOrganizationSlug(orgName)}</code>
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground">Business email</label>
                <input
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="hello@business.in"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground">Contact number</label>
                <input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-foreground">
                  GSTIN <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="15-character GSTIN"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">First outlet</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-foreground">Outlet name</label>
                <input
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  placeholder="Main Branch"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground">Outlet code</label>
                <input
                  value={outletCode}
                  onChange={(e) => setOutletCode(e.target.value.toUpperCase())}
                  placeholder="MAIN-01"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-foreground">Address</label>
                <input
                  value={outletAddress}
                  onChange={(e) => setOutletAddress(e.target.value)}
                  placeholder="Street address"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground">City</label>
                <input
                  value={outletCity}
                  onChange={(e) => setOutletCity(e.target.value)}
                  placeholder="City"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground">State</label>
                <input
                  value={outletState}
                  onChange={(e) => setOutletState(e.target.value)}
                  placeholder="State"
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Review workspace details</h2>
            <dl className="grid gap-3 rounded-lg border border-border bg-background p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Business type</dt>
                <dd className="font-medium text-foreground">{BUSINESS_LABELS[businessType]}</dd>
              </div>
              <div>
                <dt className="text-muted">Organization</dt>
                <dd className="font-medium text-foreground">{orgName || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="font-medium text-foreground">{businessEmail || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Phone</dt>
                <dd className="font-medium text-foreground">{contactPhone || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">First outlet</dt>
                <dd className="font-medium text-foreground">
                  {outletName ? `${outletName} (${outletCode})` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Location</dt>
                <dd className="font-medium text-foreground">
                  {[outletCity, outletState].filter(Boolean).join(", ") || "—"}
                </dd>
              </div>
            </dl>
            {saveMessage && (
              <div
                role="alert"
                className={`rounded-lg border px-4 py-3 text-sm ${
                  saveMessage.ok
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-warning/40 bg-warning/10 text-foreground"
                }`}
              >
                {saveMessage.text}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError(null);
              setStep((prev) => Math.max(1, prev - 1));
            }}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground disabled:opacity-40"
          >
            Back
          </button>

          {step < ONBOARDING_STEPS.length ? (
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-dark"
            >
              Continue
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleComplete}
                className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-60"
              >
                {submitting ? "Creating..." : "Create workspace"}
              </button>
              <Link
                href="/dashboard"
                className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-background"
              >
                Open dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
