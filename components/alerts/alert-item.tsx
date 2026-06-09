"use client";

import { formatDistanceToNow } from "date-fns";
import { BellRing, BellOff, Trash2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AlertRow, AlertSeverity } from "@/types/supabase";

const severityConfig: Record<
  AlertSeverity,
  { label: string; color: string; dot: string }
> = {
  critical: { label: "Critical", color: "bg-red-500/10 text-red-600 border-red-500/20", dot: "bg-red-500" },
  high: { label: "High", color: "bg-orange-500/10 text-orange-600 border-orange-500/20", dot: "bg-orange-500" },
  medium: { label: "Medium", color: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", dot: "bg-yellow-500" },
  low: { label: "Low", color: "bg-blue-500/10 text-blue-600 border-blue-500/20", dot: "bg-blue-500" },
};

const typeIcons: Record<string, string> = {
  new_report: "📱",
  hotspot: "🔥",
  zone_risk_change: "⚠️",
  preventive: "🛡️",
};

type AlertItemProps = {
  alert: AlertRow;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
};

export function AlertItem({ alert, onMarkRead, onDismiss }: AlertItemProps) {
  const config = severityConfig[alert.severity] ?? severityConfig.low;

  return (
    <div
      className={cn(
        "group relative flex gap-4 rounded-lg border p-4 transition-colors",
        alert.read
          ? "border-border/40 bg-background"
          : "border-primary/20 bg-primary/5",
      )}
    >
      {/* Unread indicator dot */}
      {!alert.read && (
        <span
          className={cn(
            "absolute left-2 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full",
            config.dot,
          )}
        />
      )}

      {/* Icon */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-lg">
        {typeIcons[alert.type] ?? "🔔"}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3
              className={cn(
                "truncate text-sm font-medium",
                !alert.read && "font-semibold",
              )}
            >
              {alert.title}
            </h3>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
              {alert.message}
            </p>
          </div>

          <Badge
            variant="outline"
            className={cn("shrink-0 text-[10px] font-medium", config.color)}
          >
            {config.label}
          </Badge>
        </div>

        {/* Footer */}
        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span>
            {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
          </span>
          {alert.radius_meters && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {alert.radius_meters}m radius
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 flex-col gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        {!alert.read && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Mark as read"
            onClick={() => onMarkRead(alert.id)}
          >
            <BellRing className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-destructive/70 hover:text-destructive"
          title="Dismiss"
          onClick={() => onDismiss(alert.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
