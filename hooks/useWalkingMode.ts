"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";
import { toast } from "sonner";

type WalkingModeState = "inactive" | "active" | "expiring";

type WalkingModeConfig = {
  /** Duration in minutes (default: 30) */
  durationMinutes: number;
  /** Enable aggressive alerts */
  aggressiveAlerts: boolean;
  /** Share location with emergency contacts (future) */
  shareLocation: boolean;
};

const DEFAULT_CONFIG: WalkingModeConfig = {
  durationMinutes: 30,
  aggressiveAlerts: true,
  shareLocation: false,
};

/**
 * Walking / Cycling Mode.
 *
 * When active:
 * - Alert radius expands from 300m to 500m
 * - Sound alerts play for ALL severities (not just high+)
 * - Push notifications send for all alerts (not just unread)
 * - Timer counts down, auto-deactivates
 * - Banner shows at top of dashboard
 */
export function useWalkingMode() {
  const [state, setState] = useState<WalkingModeState>("inactive");
  const [config, setConfig] = useState<WalkingModeConfig>(DEFAULT_CONFIG);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startWalkingMode = useCallback(
    (minutes?: number) => {
      const duration = minutes ?? config.durationMinutes;
      const endTime = Date.now() + duration * 60 * 1000;

      // Save to localStorage so it persists across page navigations
      localStorage.setItem(
        "guardiansnatch_walking_mode",
        JSON.stringify({
          endTime,
          config,
        }),
      );

      setState("active");
      setTimeLeft(duration * 60);
      toast("🚶 Walking mode active", {
        description: `Aggressive alerts for ${duration} minutes. Stay safe!`,
        duration: 4000,
      });
    },
    [config],
  );

  const stopWalkingMode = useCallback(() => {
    localStorage.removeItem("guardiansnatch_walking_mode");
    setState("inactive");
    setTimeLeft(0);
    toast("Walking mode ended", {
      description: "You're back to standard alert coverage.",
      duration: 3000,
    });
  }, []);

  // Check for saved walking mode on mount
  useEffect(() => {
    const saved = localStorage.getItem("guardiansnatch_walking_mode");
    if (saved) {
      try {
        const { endTime, config: savedConfig } = JSON.parse(saved);
        const remaining = Math.max(
          0,
          Math.floor((endTime - Date.now()) / 1000),
        );

        if (remaining > 0) {
          setState("active");
          setTimeLeft(remaining);
          setConfig(savedConfig);
        } else {
          localStorage.removeItem("guardiansnatch_walking_mode");
        }
      } catch {
        localStorage.removeItem("guardiansnatch_walking_mode");
      }
    }
  }, []);

  // Countdown timer
  useEffect(() => {
    if (state !== "active") return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stopWalkingMode();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state, stopWalkingMode]);

  // 30s warning
  useEffect(() => {
    if (timeLeft === 30) {
      setState("expiring");
      toast("Walking mode ending soon", {
        description: "30 seconds remaining. Extend to stay protected.",
        duration: 5000,
        action: {
          label: "Extend 15min",
          onClick: () => startWalkingMode(15),
        },
      });
    }
  }, [timeLeft, startWalkingMode]);

  const formatTime = useCallback(() => {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }, [timeLeft]);

  return {
    state,
    timeLeft,
    config,
    isActive: state === "active" || state === "expiring",
    formatTime,
    startWalkingMode,
    stopWalkingMode,
    setConfig,
  };
}
