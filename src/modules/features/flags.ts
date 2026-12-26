import { cache } from "react";
import { isSupabaseConfigured } from "@/config/env";
import { createSupabaseServerClient } from "@/lib/database/supabase/server";
import {
  DEFAULT_FEATURE_FLAGS,
  PLATFORM_FEATURE_KEYS,
  PLATFORM_FEATURE_META,
  VALID_PLAN_CODES,
  isValidFeatureKey,
  isValidPlanCode,
  normalizeFeatureFlags,
  type PlatformFeatureFlagMap,
  type PlatformFeatureKey,
  type ValidPlanCode,
} from "./constants";

export {
  DEFAULT_FEATURE_FLAGS,
  PLATFORM_FEATURE_KEYS,
  PLATFORM_FEATURE_META,
  VALID_PLAN_CODES,
  isValidFeatureKey,
  isValidPlanCode,
  normalizeFeatureFlags,
  type PlatformFeatureFlagMap,
  type PlatformFeatureKey,
  type ValidPlanCode,
};

export interface FeatureFlagsSnapshot {
  flags: PlatformFeatureFlagMap;
  migrationReady: boolean;
}

/**
 * Memoized feature-flag reader with migration readiness status.
 * All optional features safely default to OFF (false) until migration 0012 is run
 * and Master Admin toggles them ON.
 */
export const getPlatformFeatureFlagsWithStatus = cache(
  async (): Promise<FeatureFlagsSnapshot> => {
    if (!isSupabaseConfigured()) {
      return { flags: { ...DEFAULT_FEATURE_FLAGS }, migrationReady: false };
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("platform_feature_flags")
      .select("key, is_enabled");

    if (error || !data) {
      return { flags: { ...DEFAULT_FEATURE_FLAGS }, migrationReady: false };
    }

    return {
      flags: normalizeFeatureFlags(data),
      migrationReady: true,
    };
  },
);

export const getPlatformFeatureFlags = cache(
  async (): Promise<PlatformFeatureFlagMap> => {
    const snapshot = await getPlatformFeatureFlagsWithStatus();
    return snapshot.flags;
  },
);
