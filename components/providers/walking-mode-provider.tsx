"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { toast } from "sonner";

type WalkingModeState = "inactive" | "active" | "expiring";

type WalkingModeConfig = {
  durationMinutes: number;
  aggressiveAlerts: boolean;
  shareLocation: boolean;
};

const DEFAULT_CONFIG: WalkingModeConfig = {
  durationMinutes: 30,
  aggressiveAlerts: true,
  shareLocation: false,
};

type WalkingModeContextValue = {
  state: WalkingModeState;
  isActive: boolean;
  timeLeft: number;
  config: WalkingModeConfig;
  formatTime: () => string;
  startWalkingMode: (minutes?: number) => void;
  stopWalkingMode: () => void;
  setConfig: (config: WalkingModeConfig) => void;
};

const WalkingModeContext = createContext<WalkingModeContextValue>({
  state: "inactive",
  isActive: false,
  timeLeft: 0,
  config: DEFAULT_CONFIG,
  formatTime: () => "0:00",
  startWalkingMode: () => {},
  stopWalkingMode: () => {},
  setConfig: () => {},
});

export function useWalkingMode() {
  return useContext(WalkingModeContext);
}

const LS_KEY = "guardiansnatch_walking_mode";

export function WalkingModeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalkingModeState>("inactive");
  const [config, setConfig] = useState<WalkingModeConfig>(DEFAULT_CONFIG);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startWalkingMode = useCallback(
    (minutes?: number) => {
      const duration = minutes ?? config.durationMinutes;
      const endTime = Date.now() + duration * 60 * 1000;

      localStorage.setItem(
        LS_KEY,
        JSON.stringify({ endTime, config }),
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
    localStorage.removeItem(LS_KEY);
    setState("inactive");
    setTimeLeft(0);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    toast("Walking mode ended", {
      description: "You're back to standard alert coverage.",
      duration: 3000,
    });
  }, []);

  // Check localStorage + listen for storage events (cross-tab sync)
  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      try {
        const { endTime, config: savedConfig } = JSON.parse(saved);
        const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        if (remaining > 0) {
          setState("active");
          setTimeLeft(remaining);
          setConfig(savedConfig);
        } else {
          localStorage.removeItem(LS_KEY);
        }
      } catch {
        localStorage.removeItem(LS_KEY);
      }
    }

    // Listen for storage events (e.g., when started from another tab)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LS_KEY) {
        if (!e.newValue) {
          stopWalkingMode();
          return;
        }
        try {
          const { endTime, config: savedConfig } = JSON.parse(e.newValue);
          const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
          if (remaining > 0) {
            setState("active");
            setTimeLeft(remaining);
            setConfig(savedConfig);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [stopWalkingMode]);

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

  return (
    <WalkingModeContext.Provider
      value={{
        state,
        isActive: state === "active" || state === "expiring",
        timeLeft,
        config,
        formatTime,
        startWalkingMode,
        stopWalkingMode,
        setConfig,
      }}
    >
      {children}
    </WalkingModeContext.Provider>
  );
}
