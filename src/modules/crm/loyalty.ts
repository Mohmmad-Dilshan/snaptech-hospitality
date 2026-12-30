export type MainMenuOrderMode = "view_only" | "takeaway";

export interface LoyaltyConfig {
  enabled: boolean;
  targetOrders: number;
  rewardLabel: string;
}

export interface LoyaltyProgress {
  orderCount: number;
  targetOrders: number;
  remainingOrders: number;
  rewardsEarned: number;
  redeemedCount: number;
  availableRewards: number;
  progressPercent: number;
  unlocked: boolean;
  rewardLabel: string;
}

export const DEFAULT_LOYALTY_CONFIG: LoyaltyConfig = {
  enabled: false,
  targetOrders: 50,
  rewardLabel: "1 Free Coffee",
};

export function resolveMainMenuOrderMode(
  raw: string | null | undefined,
): MainMenuOrderMode {
  return raw === "takeaway" ? "takeaway" : "view_only";
}

/**
 * Normalizes Indian / international phone inputs into a canonical 10-digit key
 * so "+91 98765 43210", "09876543210", and "9876543210" all match the same guest.
 */
export function normalizePhoneKey(raw: string | null | undefined): string {
  if (!raw) return "";
  const digits = raw.replaceAll(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return "";
}

export function computeLoyaltyProgress(
  orderCount: number,
  targetOrders: number,
  rewardLabel: string,
  redeemedCount = 0,
): LoyaltyProgress {
  const safeCount = Math.max(0, Math.floor(orderCount));
  const safeTarget = Math.min(500, Math.max(2, Math.floor(targetOrders || 50)));
  const cleanLabel = rewardLabel.trim() || "1 Free Coffee";
  const rewardsEarned = Math.floor(safeCount / safeTarget);
  const safeRedeemed = Math.min(rewardsEarned, Math.max(0, Math.floor(redeemedCount)));
  const availableRewards = Math.max(0, rewardsEarned - safeRedeemed);
  const unlocked = availableRewards > 0;
  const nextMilestone = (safeRedeemed + 1) * safeTarget;
  const remainder = safeCount % safeTarget;
  const remainingOrders = unlocked ? 0 : Math.max(0, nextMilestone - safeCount);
  const progressPercent = unlocked
    ? 100
    : Math.min(100, Math.round((remainder / safeTarget) * 100));

  return {
    orderCount: safeCount,
    targetOrders: safeTarget,
    remainingOrders,
    rewardsEarned,
    redeemedCount: safeRedeemed,
    availableRewards,
    progressPercent,
    unlocked,
    rewardLabel: cleanLabel,
  };
}
