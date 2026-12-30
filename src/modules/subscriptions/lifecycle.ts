import type { BillingCycle } from "./entitlements.ts";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
export const DEFAULT_TRIAL_DAYS = 30;
export const EXPIRING_SOON_DAYS = 5;

export const CYCLE_DURATION_DAYS: Record<BillingCycle, number> = {
  "1m": 30,
  "3m": 90,
  "6m": 180,
  "12m": 365,
};

export interface SubscriptionSnapshot {
  status: string;
  trialEndsAt?: string | null;
  currentPeriodEnd?: string | null;
}

export type LifecycleState =
  | "trialing"
  | "active"
  | "expiring_soon"
  | "expired"
  | "cancelled";

export interface OrgSubscriptionLifecycle {
  state: LifecycleState;
  isPaidActive: boolean;
  isCustom: boolean;
  endsAt: string;
  formattedEndDate: string;
  daysRemaining: number;
  daysOverdue: number;
  totalDays: number;
  progressPercent: number;
  badgeLabel: string;
  tone: "primary" | "success" | "warning" | "danger";
}

function formatDateIst(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function parseValidTime(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ts = new Date(iso).getTime();
  return Number.isNaN(ts) ? null : ts;
}

/**
 * Computes an organization's real per-business trial / paid expiry status.
 * Falls back cleanly to `orgCreatedAt + defaultTrialDays` when no `subscriptions` row exists.
 */
export function computeOrgSubscriptionLifecycle(
  orgCreatedAt: string,
  subscription: SubscriptionSnapshot | null | undefined,
  options?: {
    now?: Date;
    defaultTrialDays?: number;
  },
): OrgSubscriptionLifecycle {
  const nowMs = (options?.now ?? new Date()).getTime();
  const defaultTrialDays = Math.max(1, options?.defaultTrialDays ?? DEFAULT_TRIAL_DAYS);
  const createdMs = parseValidTime(orgCreatedAt) ?? nowMs;

  const isPaidRow = subscription?.status === "active";
  const isCancelledRow = subscription?.status === "cancelled";
  const rawEndMs = isPaidRow
    ? parseValidTime(subscription?.currentPeriodEnd)
    : parseValidTime(subscription?.trialEndsAt) ?? parseValidTime(subscription?.currentPeriodEnd);

  const isCustom = rawEndMs != null;
  const endsMs = rawEndMs ?? createdMs + defaultTrialDays * MS_PER_DAY;
  const endsAt = new Date(endsMs).toISOString();
  const formattedEndDate = formatDateIst(endsAt);

  const diffMs = endsMs - nowMs;
  const daysRemaining = diffMs > 0 ? Math.ceil(diffMs / MS_PER_DAY) : 0;
  const daysOverdue = diffMs < 0 ? Math.floor(Math.abs(diffMs) / MS_PER_DAY) : 0;
  const totalDays = isPaidRow
    ? Math.max(30, daysRemaining)
    : Math.max(defaultTrialDays, Math.ceil(Math.max(0, endsMs - createdMs) / MS_PER_DAY));
  const elapsedDays = Math.max(0, totalDays - daysRemaining);
  const progressPercent = Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));

  if (isCancelledRow) {
    return {
      state: "cancelled",
      isPaidActive: false,
      isCustom: true,
      endsAt,
      formattedEndDate,
      daysRemaining: 0,
      daysOverdue,
      totalDays,
      progressPercent: 100,
      badgeLabel: "Cancelled",
      tone: "danger",
    };
  }

  if (diffMs <= 0) {
    const prefix = isPaidRow ? "Plan Expired" : "Trial Expired";
    const overdueSuffix = daysOverdue > 0 ? ` · ${daysOverdue}d ago` : "";
    return {
      state: "expired",
      isPaidActive: false,
      isCustom,
      endsAt,
      formattedEndDate,
      daysRemaining: 0,
      daysOverdue,
      totalDays,
      progressPercent: 100,
      badgeLabel: `${prefix}${overdueSuffix}`,
      tone: "danger",
    };
  }

  if (daysRemaining <= EXPIRING_SOON_DAYS) {
    const kind = isPaidRow ? "Plan" : "Trial";
    return {
      state: "expiring_soon",
      isPaidActive: isPaidRow,
      isCustom,
      endsAt,
      formattedEndDate,
      daysRemaining,
      daysOverdue: 0,
      totalDays,
      progressPercent,
      badgeLabel: `${kind} · ${daysRemaining}d left`,
      tone: "warning",
    };
  }

  if (isPaidRow) {
    return {
      state: "active",
      isPaidActive: true,
      isCustom: true,
      endsAt,
      formattedEndDate,
      daysRemaining,
      daysOverdue: 0,
      totalDays,
      progressPercent,
      badgeLabel: `Paid · ${daysRemaining}d left`,
      tone: "success",
    };
  }

  return {
    state: "trialing",
    isPaidActive: false,
    isCustom,
    endsAt,
    formattedEndDate,
    daysRemaining,
    daysOverdue: 0,
    totalDays,
    progressPercent,
    badgeLabel: `Trial · ${daysRemaining}d left`,
    tone: "primary",
  };
}

/**
 * Adds days on top of the current future end date, or from `now` if already expired.
 */
export function extendExpiryDate(
  currentEndsAtIso: string | null | undefined,
  daysToAdd: number,
  now: Date = new Date(),
): string {
  const nowMs = now.getTime();
  const currentMs = parseValidTime(currentEndsAtIso);
  const baseMs = currentMs != null && currentMs > nowMs ? currentMs : nowMs;
  return new Date(baseMs + Math.max(1, daysToAdd) * MS_PER_DAY).toISOString();
}

/**
 * Computes end date for a paid billing cycle (1m / 3m / 6m / 12m).
 * Stacks onto remaining paid days when renewing early; otherwise starts from `now`.
 */
export function computePaidPeriodEnd(
  cycle: BillingCycle,
  currentPaidEndsAtIso: string | null | undefined,
  isCurrentlyPaidActive: boolean,
  now: Date = new Date(),
): string {
  const days = CYCLE_DURATION_DAYS[cycle] ?? 30;
  return extendExpiryDate(isCurrentlyPaidActive ? currentPaidEndsAtIso : null, days, now);
}
