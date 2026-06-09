"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { Circle, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { useRiskPrediction, type PredictedRisk } from "@/hooks/useRiskPrediction";
import { useSubscription } from "@/hooks/useSubscription";
import { UpgradeGate } from "@/components/subscription/upgrade-gate";
import { Button } from "@/components/ui/button";
import { Loader2, BrainCircuit, RefreshCw } from "lucide-react";

/**
 * Predicted Risk Overlay.
 *
 * Shows AI-analyzed risk zones on the map with severity colors.
 * Fetches existing risk scores on mount.
 * Pro users can trigger fresh analysis.
 */
export function PredictedRiskOverlay() {
  const { prediction, history, predicting, analyzeLocation, fetchRiskScores } =
    useRiskPrediction();
  const { isPro } = useSubscription();
  const map = useMap();
  const [scores, setScores] = useState<PredictedRisk[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Load existing risk scores on mount
  useEffect(() => {
    fetchRiskScores().then((s) => setScores(s));
  }, [fetchRiskScores]);

  // Merge history into scores
  const allScores = useMemo(() => {
    const ids = new Set<string>();
    const merged: PredictedRisk[] = [];

    for (const s of [...scores, ...history]) {
      const key = `${s.latitude.toFixed(3)},${s.longitude.toFixed(3)}`;
      if (!ids.has(key)) {
        ids.add(key);
        merged.push(s);
      }
    }
    return merged;
  }, [scores, history]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const fresh = await fetchRiskScores();
    setScores(fresh);
    setRefreshing(false);
  }, [fetchRiskScores]);

  const handleAnalyzeHere = useCallback(async () => {
    const center = map.getCenter();
    await analyzeLocation(center.lat, center.lng, "Current map area");
    setScores((prev) => {
      if (prediction) {
        return [prediction, ...prev];
      }
      return prev;
    });
  }, [map, analyzeLocation, prediction]);

  return (
    <>
      {/* Control buttons */}
      <div className="absolute right-3 top-16 z-[1000] flex flex-col gap-1">
        <Button
          variant="secondary"
          size="sm"
          className="h-8 gap-1.5 bg-white/90 text-xs shadow-md backdrop-blur-sm dark:bg-neutral-800/90"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          Refresh
        </Button>

        {isPro && (
          <Button
            variant="secondary"
            size="sm"
            className="h-8 gap-1.5 bg-white/90 text-xs shadow-md backdrop-blur-sm dark:bg-neutral-800/90"
            onClick={handleAnalyzeHere}
            disabled={predicting}
          >
            {predicting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <BrainCircuit className="h-3 w-3" />
            )}
            AI Analyze
          </Button>
        )}
      </div>

      {/* Risk circles */}
      {allScores.map((risk, i) => (
        <RiskCircle key={`${risk.latitude}-${risk.longitude}-${i}`} risk={risk} />
      ))}
    </>
  );
}

function RiskCircle({ risk }: { risk: PredictedRisk }) {
  const color = getRiskColor(risk.riskScore);
  const opacity = risk.riskScore / 100;

  return (
    <Circle
      center={[risk.latitude, risk.longitude]}
      radius={risk.riskScore * 8} // radius scales with risk
      pathOptions={{
        color,
        fillColor: color,
        fillOpacity: opacity * 0.25,
        weight: 2,
        opacity: 0.6,
      }}
    >
      <Popup>
        <div className="min-w-[200px]">
          {/* Risk level badge */}
          <div
            className="mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: `${color}20`,
              color: color,
            }}
          >
            <BrainCircuit className="h-3 w-3" />
            AI Predicted Risk
          </div>

          {/* Score */}
          <div className="mb-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold" style={{ color }}>
              {risk.riskScore}%
            </span>
            <span className="text-xs text-muted-foreground capitalize">
              {risk.level}
            </span>
          </div>

          {/* Explanation */}
          <p className="text-xs text-muted-foreground">
            {risk.explanation}
          </p>

          {/* Peak window */}
          {risk.peakRiskWindow && (
            <div className="mt-1.5 text-[10px] text-muted-foreground">
              Peak risk: <strong>{risk.peakRiskWindow}</strong>
            </div>
          )}
        </div>
      </Popup>
    </Circle>
  );
}

function getRiskColor(score: number): string {
  if (score >= 80) return "#dc2626"; // severe - red
  if (score >= 60) return "#ea580c"; // high - orange
  if (score >= 40) return "#ca8a04"; // moderate - yellow
  return "#2563eb"; // low - blue
}
