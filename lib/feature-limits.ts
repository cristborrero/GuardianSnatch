/**
 * Feature limits per subscription tier.
 *
 * These are used client-side for UI gating (showing locked features)
 * AND server-side for enforcing limits.
 *
 * Tiers: free → premium → pro
 */

export type TierId = "free" | "premium_monthly" | "premium_yearly" | "pro_monthly" | "pro_yearly";

/**
 * Normalize a tier to a base access level for gating.
 * premium_monthly/yearly → "premium"
 * pro_monthly/yearly → "pro"
 */
export type AccessLevel = "free" | "premium" | "pro";

export function getAccessLevel(tier: string): AccessLevel {
  if (tier.startsWith("pro")) return "pro";
  if (tier.startsWith("premium")) return "premium";
  return "free";
}

export interface TierLimits {
  /** Max reports per month. -1 = unlimited */
  reportsPerMonth: number;
  /** Max active watch zones */
  maxWatchZones: number;
  /** Alert history retention (hours). -1 = unlimited */
  alertHistoryHours: number;
  /** AI risk prediction access */
  aiPrediction: boolean;
  /** Report export (CSV/PDF) */
  reportExport: boolean;
  /** Priority alerts */
  priorityAlerts: boolean;
  /** Longer data retention (days) */
  dataRetentionDays: number;
}

export const TIER_LIMITS: Record<AccessLevel, TierLimits> = {
  free: {
    reportsPerMonth: 3,
    maxWatchZones: 1,
    alertHistoryHours: 48, // 2 days
    aiPrediction: false,
    reportExport: false,
    priorityAlerts: false,
    dataRetentionDays: 30,
  },
  premium: {
    reportsPerMonth: -1, // Unlimited
    maxWatchZones: 5,
    alertHistoryHours: -1, // Unlimited
    aiPrediction: false,
    reportExport: false,
    priorityAlerts: false,
    dataRetentionDays: 90,
  },
  pro: {
    reportsPerMonth: -1, // Unlimited
    maxWatchZones: 20,
    alertHistoryHours: -1, // Unlimited
    aiPrediction: true,
    reportExport: true,
    priorityAlerts: true,
    dataRetentionDays: 365,
  },
};

/**
 * Get the limits for a given tier string.
 */
export function getLimits(tier: string): TierLimits {
  const level = getAccessLevel(tier);
  return TIER_LIMITS[level];
}

/**
 * Check if a feature is available for the given tier.
 */
export function canAccess(
  tier: string,
  feature: keyof TierLimits,
): boolean {
  const limits = getLimits(tier);
  const value = limits[feature];
  if (typeof value === "number") {
    return value === -1 || value > 0;
  }
  return value === true;
}
