"use client";

import { useState, useEffect, useCallback } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";
import { getLimits, getAccessLevel, canAccess } from "@/lib/feature-limits";
import type { TierLimits, AccessLevel } from "@/lib/feature-limits";
import type { SubscriptionRow } from "@/types/supabase";

export type { TierLimits, AccessLevel };

export type SubscriptionState = {
  /** Raw subscription from DB (null for free users) */
  subscription: SubscriptionRow | null;
  /** Current tier string (free, premium_monthly, pro_yearly, etc.) */
  tier: string;
  /** Normalized access level (free, premium, pro) */
  accessLevel: AccessLevel;
  /** Computed feature limits */
  limits: TierLimits;
  /** Loading state */
  loading: boolean;
  /** Error message */
  error: string | null;
  /** Whether the user has an active paid plan */
  isPaid: boolean;
  /** Whether the user has a Pro plan */
  isPro: boolean;
};

/**
 * Hook to fetch and cache the current user's subscription.
 * Provides feature limits and access level checks.
 *
 * Usage:
 *   const { tier, limits, isPaid } = useSubscription();
 *   const canCreateReport = limits.reportsPerMonth === -1 || reportCount < limits.reportsPerMonth;
 */
export function useSubscription() {
  const [state, setState] = useState<SubscriptionState>({
    subscription: null,
    tier: "free",
    accessLevel: "free",
    limits: getLimits("free"),
    loading: true,
    error: null,
    isPaid: false,
    isPro: false,
  });

  const fetchSubscription = useCallback(async () => {
    try {
      const supabase = createSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setState((prev) => ({ ...prev, loading: false }));
        return;
      }

      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      const row = data as unknown as SubscriptionRow | null;
      const tier = row?.tier ?? "free";
      const limits = getLimits(tier);
      const accessLevel = getAccessLevel(tier);

      setState({
        subscription: row,
        tier,
        accessLevel,
        limits,
        loading: false,
        error: null,
        isPaid: tier !== "free",
        isPro: accessLevel === "pro",
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load subscription",
      }));
    }
  }, []);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  // Helper for feature checking
  const checkAccess = useCallback(
    (feature: keyof TierLimits): boolean => {
      return canAccess(state.tier, feature);
    },
    [state.tier],
  );

  return { ...state, refetch: fetchSubscription, checkAccess };
}
