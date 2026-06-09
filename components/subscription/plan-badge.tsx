"use client";

import React from "react";
import { Crown, Sparkles, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSubscription } from "@/hooks/useSubscription";
import { Badge } from "@/components/ui/badge";

type PlanBadgeProps = {
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Show in the navbar/dropdown (compact) */
  variant?: "badge" | "full";
};

/**
 * Shows the current subscription plan level.
 * Use in navbar dropdown, settings header, or dashboard.
 */
export function PlanBadge({
  size = "sm",
  variant = "badge",
}: PlanBadgeProps) {
  const { tier, isPaid, isPro, loading } = useSubscription();

  if (loading) return null;

  // Free users don't show a badge
  if (tier === "free") return null;

  const label = isPro ? "Pro" : "Premium";
  const icon = isPro ? Crown : Sparkles;

  if (variant === "badge") {
    return (
      <Badge
        className={cn(
          "gap-1 font-medium",
          size === "sm" && "text-[10px] px-1.5 py-0 h-5",
          isPro
            ? "bg-amber-500/15 text-amber-600 border-amber-500/20"
            : "bg-blue-500/15 text-blue-600 border-blue-500/20",
        )}
        variant="outline"
      >
        {React.createElement(icon, {
          className: cn(size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"),
        })}
        {label}
      </Badge>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2",
        isPro
          ? "bg-amber-500/10 border border-amber-500/20"
          : "bg-blue-500/10 border border-blue-500/20",
      )}
    >
      <Shield
        className={cn(
          "h-4 w-4",
          isPro ? "text-amber-500" : "text-blue-500",
        )}
      />
      <div className="flex-1">
        <p
          className={cn(
            "text-xs font-medium",
            isPro ? "text-amber-600" : "text-blue-600",
          )}
        >
          {label} Plan
        </p>
        <p className="text-[10px] text-muted-foreground">
          {isPro ? "All features unlocked" : "Premium features active"}
        </p>
      </div>
    </div>
  );
}
