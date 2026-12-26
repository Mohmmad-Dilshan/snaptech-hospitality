"use client";

import { useState, useTransition } from "react";
import { Lock, Save } from "lucide-react";
import { updateVenueSettingsAction } from "@/modules/settings/actions";

export interface VenueSettingsValues {
  businessName: string;
  businessType: string;
  businessEmail: string;
  contactPhone: string;
  gstin: string;
  outletName: string;
  address: string;
  city: string;
  state: string;
}

const BUSINESS_TYPES = [
  { value: "restaurant", label: "Restaurant" },
  { value: "cafe", label: "Cafe / Coffee Shop" },
  { value: "hotel", label: "Hotel / Stay" },
  { value: "bar", label: "Bar / Lounge" },
  { value: "cloud_kitchen", label: "Cloud Kitchen" },
  { value: "bakery", label: "Bakery / Dessert" },
  { value: "food_court", label: "Food Court" },
  { value: "resort", label: "Resort" },
] as const;

export function VenueSettingsForm({
  initialValues,
  editingEnabled,
  canEditRole,
}: Readonly<{
  initialValues: VenueSettingsValues;
  editingEnabled: boolean;
  canEditRole: boolean;
}>) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const editable = editingEnabled && canEditRole;

  return (
    <div className="space-y-4">
      {!editingEnabled && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-subtle/70 px-4 py-3 text-xs font-medium text-muted">
          <Lock className="h-4 w-4 shrink-0" />
          Editing is currently turned off by Snaptech Admin. Your current venue details are shown below.
        </div>
      )}

      {editingEnabled && !canEditRole && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-subtle/70 px-4 py-3 text-xs font-medium text-muted">
          <Lock className="h-4 w-4 shrink-0" />
          Only an Owner or Admin can edit venue settings.
        </div>
      )}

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
        className="surface-panel space-y-5 rounded-2xl p-5 sm:p-6"
        action={(formData) => {
          if (!editable) return;
          startTransition(async () => {
            const res = await updateVenueSettingsAction(formData);
            setFeedback({ ok: res.ok, text: res.message });
          });
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Business Name</span>
            <input
              name="businessName"
              defaultValue={initialValues.businessName}
              disabled={!editable}
              required
              className="input-field disabled:opacity-70"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Business Type</span>
            <select
              name="businessType"
              defaultValue={initialValues.businessType}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Contact Phone</span>
            <input
              name="contactPhone"
              type="tel"
              placeholder="+91 98765 43210"
              defaultValue={initialValues.contactPhone}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Business Email</span>
            <input
              name="businessEmail"
              type="email"
              placeholder="hello@yourvenue.com"
              defaultValue={initialValues.businessEmail}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>GSTIN (Optional)</span>
            <input
              name="gstin"
              placeholder="22AAAAA0000A1Z5"
              defaultValue={initialValues.gstin}
              disabled={!editable}
              maxLength={20}
              className="input-field uppercase disabled:opacity-70"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Primary Outlet Name</span>
            <input
              name="outletName"
              defaultValue={initialValues.outletName}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5 text-xs font-semibold text-foreground sm:col-span-3">
            <span>Address</span>
            <input
              name="address"
              placeholder="Street, area, landmark"
              defaultValue={initialValues.address}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground sm:col-span-2">
            <span>City</span>
            <input
              name="city"
              placeholder="Jaipur"
              defaultValue={initialValues.city}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>State</span>
            <input
              name="state"
              placeholder="Rajasthan"
              defaultValue={initialValues.state}
              disabled={!editable}
              className="input-field disabled:opacity-70"
            />
          </label>
        </div>

        {editable && (
          <div className="flex justify-end border-t border-border pt-4">
            <button type="submit" disabled={pending} className="btn-primary !h-10 !text-xs">
              <Save className="h-3.5 w-3.5" />
              {pending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
