"use client";

import { Footprints, Clock, Bell, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWalkingMode } from "@/components/providers/walking-mode-provider";
import { cn } from "@/lib/utils";

/**
 * Walking Mode Banner.
 * Shows at the top of the dashboard when walking mode is active.
 */
export function WalkingModeBanner() {
  const {
    state,
    isActive,
    timeLeft,
    formatTime,
    stopWalkingMode,
    startWalkingMode,
  } = useWalkingMode();

  if (!isActive) return null;

  const isExpiring = timeLeft <= 30;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 px-4 py-2 text-sm",
        isExpiring
          ? "bg-destructive/10 text-destructive border-b border-destructive/20"
          : "bg-green-500/10 text-green-700 border-b border-green-500/20 dark:text-green-400",
      )}
    >
      <div className="flex items-center gap-3">
        <Footprints
          className={cn(
            "h-5 w-5",
            isExpiring ? "animate-pulse text-destructive" : "",
          )}
        />
        <div className="flex items-center gap-2">
          <span className="font-medium">
            Walking Mode Active
          </span>
          <Badge
            variant="outline"
            className={cn(
              "gap-1 text-xs font-mono",
              isExpiring
                ? "border-destructive/40 text-destructive"
                : "border-green-500/30 text-green-600 dark:text-green-400",
            )}
          >
            <Clock className="h-3 w-3" />
            {formatTime()}
          </Badge>
        </div>
        <div className="hidden items-center gap-1 sm:flex">
          <Bell className="h-3.5 w-3.5" />
          <span className="text-xs opacity-80">
            Aggressive alerts • 500m radius
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 gap-1 text-xs",
            isExpiring
              ? "text-destructive hover:bg-destructive/10"
              : "text-green-600 hover:bg-green-500/10 dark:text-green-400",
          )}
          onClick={() => startWalkingMode(15)}
        >
          <Plus className="h-3 w-3" />
          +15 min
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={stopWalkingMode}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
