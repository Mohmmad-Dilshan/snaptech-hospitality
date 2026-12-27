export const PLATFORM_FEATURE_KEYS = [
  "staff_invites",
  "venue_settings",
  "online_payments",
  "plan_upgrades",
  "enforce_plan_limits",
] as const;

export type PlatformFeatureKey = (typeof PLATFORM_FEATURE_KEYS)[number];
export type PlatformFeatureFlagMap = Record<PlatformFeatureKey, boolean>;

export const VALID_PLAN_CODES = [
  "free",
  "starter",
  "professional",
  "business_hotel",
] as const;

export type ValidPlanCode = (typeof VALID_PLAN_CODES)[number];

export const DEFAULT_FEATURE_FLAGS: PlatformFeatureFlagMap = {
  staff_invites: false,
  venue_settings: false,
  online_payments: false,
  plan_upgrades: false,
  enforce_plan_limits: false,
};

export const PLATFORM_FEATURE_META: readonly {
  key: PlatformFeatureKey;
  label: string;
  description: string;
  area: string;
}[] = [
  {
    key: "staff_invites",
    label: "Staff Invites & Role Editing",
    description: "Lets owners invite staff, change roles, and activate or pause team members.",
    area: "/dashboard/staff",
  },
  {
    key: "venue_settings",
    label: "Venue Settings Editor",
    description: "Lets owners update business name, GSTIN, contact phone, and outlet address.",
    area: "/dashboard/settings",
  },
  {
    key: "online_payments",
    label: "Online Payments (Client's Razorpay)",
    description: "Lets businesses connect their own Razorpay keys so customer payments go directly to their bank account (OFF by default).",
    area: "/dashboard/billing",
  },
  {
    key: "plan_upgrades",
    label: "Self-Service Plan Upgrades",
    description: "Lets businesses submit plan upgrade requests for Master Admin approval.",
    area: "/dashboard/subscription",
  },
  {
    key: "enforce_plan_limits",
    label: "Enforce Plan Limits (Server-Side)",
    description: "When ON, blocks creating QR codes or inviting staff above each business's assigned plan quota. Keep OFF during free trials/demos.",
    area: "/admin/plans",
  },
];

export function isValidFeatureKey(value: string): value is PlatformFeatureKey {
  return (PLATFORM_FEATURE_KEYS as readonly string[]).includes(value);
}

export function isValidPlanCode(value: string): value is ValidPlanCode {
  return (VALID_PLAN_CODES as readonly string[]).includes(value);
}

export function normalizeFeatureFlags(
  rows: ReadonlyArray<{ key: string; is_enabled?: boolean | null }> | null | undefined,
): PlatformFeatureFlagMap {
  const result: PlatformFeatureFlagMap = { ...DEFAULT_FEATURE_FLAGS };
  if (!rows) return result;
  for (const row of rows) {
    if (isValidFeatureKey(row.key)) {
      result[row.key] = Boolean(row.is_enabled);
    }
  }
  return result;
}
