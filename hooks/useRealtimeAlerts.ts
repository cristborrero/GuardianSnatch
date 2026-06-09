"use client";

import { useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { createSupabaseClient } from "@/lib/supabase/client";
import { playAlertSound, playUrgentSound } from "@/lib/alert-sound";
import type { AlertRow, AlertSeverity } from "@/types/supabase";

type RealtimeOptions = {
  /** Enable toast notifications (default: true) */
  toasts?: boolean;
  /** Enable alert sound (default: true) */
  sound?: boolean;
};

/**
 * Hook that subscribes to realtime INSERT on the alerts table.
 *
 * When a new alert arrives for the current user:
 * 1. Plays a sound (different for high/critical vs low/medium)
 * 2. Shows a toast notification via Sonner
 * 3. Calls onNewAlert callback if provided
 *
 * IMPORTANT: The DB trigger (generate_alert_for_nearby_users) creates alerts.
 * This hook listens for them and notifies the user.
 */
export function useRealtimeAlerts(options: RealtimeOptions = {}) {
  const { toasts: showToasts = true, sound: enableSound = true } = options;

  // Avoid duplicate alerts in dev (StrictMode double-fire)
  const processedIds = useRef(new Set<string>());
  // Track enabled state for the callback ref pattern
  const showToastsRef = useRef(showToasts);
  const enableSoundRef = useRef(enableSound);

  useEffect(() => {
    showToastsRef.current = showToasts;
    enableSoundRef.current = enableSound;
  }, [showToasts, enableSound]);

  const handleNewAlert = useCallback((alert: AlertRow) => {
    // Deduplicate
    if (processedIds.current.has(alert.id)) return;
    processedIds.current.add(alert.id);

    // Limit set size
    if (processedIds.current.size > 200) {
      processedIds.current.clear();
    }

    // Sound
    if (enableSoundRef.current) {
      if (alert.severity === "high" || alert.severity === "critical") {
        playUrgentSound();
      } else {
        playAlertSound();
      }
    }

    // Toast
    if (showToastsRef.current) {
      const severityColors: Record<AlertSeverity, "error" | "warning" | "info"> = {
        critical: "error",
        high: "error",
        medium: "warning",
        low: "info",
      };

      toast(alert.title, {
        description: alert.message.slice(0, 120),
        icon: getSeverityEmoji(alert.severity),
        duration: alert.severity === "high" || alert.severity === "critical" ? 8000 : 5000,
        action: {
          label: "View",
          onClick: () => {
            window.location.href = "/dashboard/alerts";
          },
        },
      });
    }
  }, []);

  useEffect(() => {
    const supabase = createSupabaseClient();

    const setup = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const channel = supabase
        .channel(`alerts-live-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "alerts",
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const newAlert = payload.new as AlertRow;
            handleNewAlert(newAlert);
          },
        )
        .subscribe();

      return channel;
    };

    const channelPromise = setup();

    return () => {
      channelPromise.then((channel) => {
        if (channel) {
          supabase.removeChannel(channel);
        }
      });
    };
  }, [handleNewAlert]);
}

function getSeverityEmoji(severity: AlertSeverity): string {
  switch (severity) {
    case "critical":
      return "🚨";
    case "high":
      return "🔴";
    case "medium":
      return "🟡";
    case "low":
      return "🔵";
  }
}
