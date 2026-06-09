"use client";

import { useState, useCallback } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { RiskAnalysisResult } from "@/lib/ai-risk-prompt";

export type PredictedRisk = {
  latitude: number;
  longitude: number;
  riskScore: number;
  level: string;
  peakRiskWindow: string;
  explanation: string;
  expiresAt: string;
};

/**
 * Hook for AI-powered risk prediction on the map.
 *
 * Analyzes a map area and returns predicted risk data.
 * Requires Pro subscription to call, but results are visible to all.
 */
export function useRiskPrediction() {
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<PredictedRisk | null>(null);
  const [history, setHistory] = useState<PredictedRisk[]>([]);

  /** Analyze risk at a specific location (client calls server action) */
  const analyzeLocation = useCallback(
    async (latitude: number, longitude: number, areaName?: string) => {
      setPredicting(true);
      setError(null);

      try {
        const { analyzeAreaRisk } = await import("@/actions/ai-risk");
        const result: RiskAnalysisResult = await analyzeAreaRisk({
          latitude,
          longitude,
          areaName,
        });

        const risk: PredictedRisk = {
          latitude,
          longitude,
          riskScore: result.riskScore,
          level: result.level,
          peakRiskWindow: result.peakRiskWindow,
          explanation: result.explanation,
          expiresAt: new Date(
            Date.now() + 2 * 60 * 60 * 1000,
          ).toISOString(),
        };

        setPrediction(risk);
        setHistory((prev) => [risk, ...prev].slice(0, 10));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to analyze risk",
        );
      } finally {
        setPredicting(false);
      }
    },
    [],
  );

  /** Fetch existing risk scores for the map view */
  const fetchRiskScores = useCallback(async () => {
    try {
      const supabase = createSupabaseClient();
      const cutoff = new Date(
        Date.now() - 2 * 60 * 60 * 1000,
      ).toISOString();

      const { data } = await supabase
        .from("risk_scores")
        .select("*")
        .gte("calculated_at", cutoff);

      if (data) {
        const scores: PredictedRisk[] = (data as unknown as Array<{
          location: unknown;
          risk_score: number;
          level: string;
          time_slot: string;
          calculated_at: string;
        }>)
          .filter((r) => r.risk_score > 0.3)
          .map((r) => {
            // Parse geography point
            const coords = parsePoint(r.location);
            return {
              latitude: coords[1],
              longitude: coords[0],
              riskScore: Math.round(r.risk_score * 100),
              level: r.level,
              peakRiskWindow: r.time_slot,
              explanation: `${r.level.toUpperCase()} risk (${Math.round(r.risk_score * 100)}%) during ${r.time_slot}`,
              expiresAt: new Date(
                new Date(r.calculated_at).getTime() + 2 * 60 * 60 * 1000,
              ).toISOString(),
            };
          });

        setHistory(scores);
        return scores;
      }
      return [];
    } catch {
      return [];
    }
  }, []);

  return {
    prediction,
    history,
    predicting,
    error,
    analyzeLocation,
    fetchRiskScores,
  };
}

function parsePoint(location: unknown): [number, number] {
  // Handle both GeoJSON and WKT formats
  const loc = location as string | { coordinates: [number, number] };
  if (typeof loc === "object" && loc && "coordinates" in loc) {
    return loc.coordinates;
  }
  // WKT: "POINT(lng lat)"
  const match = String(loc).match(/POINT\(([\d.-]+)\s+([\d.-]+)\)/);
  if (match) {
    return [parseFloat(match[1]), parseFloat(match[2])];
  }
  return [0, 0];
}
