"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { HotspotRow } from "@/types/supabase";

// ── Props ──────────────────────────────────────────────────

type HotspotLayerProps = {
  hotspots: HotspotRow[];
};

// ── Colors by level ────────────────────────────────────────

const LEVEL_STYLE: Record<
  string,
  { color: string; fillColor: string; opacity: number; weight: number }
> = {
  low: {
    color: "#22c55e",
    fillColor: "#22c55e",
    opacity: 0.4,
    weight: 1,
  },
  moderate: {
    color: "#f59e0b",
    fillColor: "#f59e0b",
    opacity: 0.5,
    weight: 1,
  },
  high: {
    color: "#f97316",
    fillColor: "#f97316",
    opacity: 0.5,
    weight: 1,
  },
  severe: {
    color: "#ef4444",
    fillColor: "#ef4444",
    opacity: 0.6,
    weight: 2,
  },
};

// ── Component ──────────────────────────────────────────────

export function HotspotLayer({ hotspots }: HotspotLayerProps) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map) return;

    // Create layer group if needed
    if (!layerRef.current) {
      layerRef.current = L.layerGroup().addTo(map);
    }

    const group = layerRef.current;
    group.clearLayers();

    hotspots.forEach((hotspot) => {
      // Parse coordinates
      let lat = 0,
        lng = 0;
      const loc = hotspot.location as
        | { type: string; coordinates: [number, number] }
        | string
        | null;

      if (loc && typeof loc === "object" && "coordinates" in loc) {
        lng = loc.coordinates[0];
        lat = loc.coordinates[1];
      } else if (typeof loc === "string") {
        const match = loc.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/);
        if (match) {
          lng = parseFloat(match[1]);
          lat = parseFloat(match[2]);
        }
      }

      if (!lat || !lng) return;

      const style = LEVEL_STYLE[hotspot.level] ?? LEVEL_STYLE.moderate;

      // Main hotspot circle
      const circle = L.circle([lat, lng], {
        radius: hotspot.radius_meters,
        ...style,
        fillOpacity: 0.2,
      });

      // Pulsing inner circle (for high/severe)
      if (hotspot.level === "high" || hotspot.level === "severe") {
        const innerCircle = L.circle([lat, lng], {
          radius: Math.max(hotspot.radius_meters * 0.3, 50),
          color: style.color,
          fillColor: style.fillColor,
          fillOpacity: 0.4,
          weight: 0,
        });
        innerCircle.addTo(group);
      }

      // Popup
      circle.bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:180px">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
            <span style="font-weight:600;font-size:14px;text-transform:capitalize">${hotspot.level} Risk Zone</span>
          </div>
          <p style="margin:0 0 4px;font-size:13px;color:#666">
            <strong>Reports:</strong> ${hotspot.report_count}<br/>
            <strong>Risk Score:</strong> ${(hotspot.predicted_risk_score * 100).toFixed(0)}%<br/>
            <strong>Radius:</strong> ${hotspot.radius_meters}m
          </p>
          <p style="margin:0;font-size:11px;color:#999">
            Expires: ${new Date(hotspot.expires_at).toLocaleString("en-GB")}
          </p>
        </div>
      `);

      group.addLayer(circle);
    });

    return () => {
      if (group) {
        group.clearLayers();
      }
    };
  }, [map, hotspots]);

  return null;
}
