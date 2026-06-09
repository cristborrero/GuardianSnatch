"use client";

import { useState, type ReactNode } from "react";
import { Lock, Shield, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSubscription } from "@/hooks/useSubscription";
import { getLimits, canAccess } from "@/lib/feature-limits";
import type { TierLimits, AccessLevel } from "@/lib/feature-limits";
import { checkoutAction } from "@/actions/stripe";

type UpgradeGateProps = {
  /** Feature key to check */
  feature: keyof TierLimits;
  /** Custom message explaining why this feature is locked */
  message?: string;
  /** The feature content (only rendered if accessible) */
  children: ReactNode;
  /** What tier this feature requires (default: "pro") */
  requiredTier?: AccessLevel;
  /** Show a simplified lock icon instead of the full card (default: false) */
  simple?: boolean;
  /** Custom upgrade button label */
  upgradeLabel?: string;
};

/**
 * Feature gating component.
 *
 * Wraps premium/pro content. If the user's plan doesn't include the feature,
 * it shows a lock screen with an upgrade prompt instead.
 *
 * Usage:
 *   <UpgradeGate feature="aiPrediction">
 *     <AIPredictionPanel />
 *   </UpgradeGate>
 */
export function UpgradeGate({
  feature,
  message,
  children,
  simple = false,
  upgradeLabel,
}: UpgradeGateProps) {
  const { tier, limits, loading, isPaid, refetch } = useSubscription();

  if (loading) {
    return <div className="flex items-center justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  }

  const hasAccess = canAccess(tier, feature);

  if (hasAccess) {
    return <>{children}</>;
  }

  if (simple) {
    return (
      <div className="relative">
        <div className="pointer-events-none select-none blur-[2px]">
          {children}
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-full bg-background/80 px-4 py-2 text-xs text-muted-foreground backdrop-blur-sm">
            <Lock className="h-3 w-3" />
            <span>Premium feature</span>
          </div>
        </div>
      </div>
    );
  }

  const featureMessages: Record<string, string> = {
    aiPrediction: "AI risk prediction and smart alerts are available on the Pro plan.",
    reportExport: "Export reports as CSV or PDF with the Pro plan.",
    priorityAlerts: "Get priority alerts before everyone else with the Pro plan.",
    maxWatchZones: "Create more watch zones by upgrading your plan.",
    reportsPerMonth: "You've reached your monthly report limit. Upgrade for unlimited reports.",
    alertHistoryHours: "Access longer alert history with a paid plan.",
  };

  const displayMessage = message ?? featureMessages[feature] ?? "Upgrade to access this feature.";

  return (
    <Card className="border-dashed border-primary/30 bg-primary/5 p-6">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Shield className="h-6 w-6 text-primary" />
        </div>
        <h3 className="mt-4 font-semibold">Premium Feature</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {displayMessage}
        </p>
        <div className="mt-4 flex gap-2">
          <form
            action={async () => {
              const formData = new FormData();
              formData.set(
                "tier",
                isPaid ? "pro_monthly" : "premium_monthly",
              );
              await checkoutAction(formData);
            }}
          >
            <Button type="submit" size="sm" className="gap-1">
              {upgradeLabel ?? (isPaid ? "Upgrade to Pro" : "See Plans")}
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      </div>
    </Card>
  );
}
