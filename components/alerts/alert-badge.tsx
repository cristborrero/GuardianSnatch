"use client";

import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertBadgeProps = {
  count: number;
  className?: string;
};

/**
 * Animated badge for the navbar/sidebar.
 * Shows unread alert count with a subtle pulse animation.
 */
export function AlertBadge({ count, className }: AlertBadgeProps) {
  if (count === 0) return null;

  return (
    <span
      className={cn(
        "absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground",
        "animate-in zoom-in-50",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
