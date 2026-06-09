"use client";

import { useMemo } from "react";
import { Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";
import type { ReportRow } from "@/types/supabase";

// ── Props ──────────────────────────────────────────────────

type MarkerClusterLayerProps = {
  reports: ReportRow[];
  icons: Record<string, L.DivIcon>;
};

// ── React Leaflet doesn't have native MarkerCluster support ─
// We create the cluster group manually and add markers.
// Using a custom component via the map instance.

import { useMap } from "react-leaflet";
import { useEffect, useRef } from "react";

function createClusterGroup(): L.MarkerClusterGroup {
  return L.markerClusterGroup({
    chunkedLoading: true,
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    disableClusteringAtZoom: 16,
    iconCreateFunction: (cluster) => {
      const count = cluster.getChildCount();
      let color = "#6366f1"; // indigo
      let size = "40px";

      if (count >= 10) {
        color = "#ef4444"; // red
        size = "48px";
      } else if (count >= 5) {
        color = "#f59e0b"; // amber
        size = "44px";
      }

      return L.divIcon({
        html: `<div style="background:${color};color:#fff;width:${size};height:${size};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)">${count}</div>`,
        className: "custom-marker-cluster",
        iconSize: L.point(parseInt(size), parseInt(size)),
      });
    },
  });
}

// ── Format time for popup ──────────────────────────────────
function formatReportTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffHours < 48) return "Yesterday";
  return `${Math.floor(diffHours / 24)}d ago`;
}

function getCategoryEmoji(category: string): string {
  const map: Record<string, string> = {
    phone_snatch: "📱",
    bike_theft: "🚲",
    ebike_theft: "⚡",
    attempted: "⚠️",
    suspicious: "👁️",
  };
  return map[category] ?? "📍";
}

function getCategoryLabel(category: string): string {
  const map: Record<string, string> = {
    phone_snatch: "Phone Snatch",
    bike_theft: "Bike Theft",
    ebike_theft: "E-Bike Theft",
    attempted: "Attempted",
    suspicious: "Suspicious",
  };
  return map[category] ?? category;
}

// ── Component that manages the cluster group ───────────────
export function MarkerClusterLayer({ reports, icons }: MarkerClusterLayerProps) {
  const map = useMap();
  const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);

  useEffect(() => {
    if (!map) return;

    // Create cluster group if needed
    if (!clusterGroupRef.current) {
      clusterGroupRef.current = createClusterGroup();
      map.addLayer(clusterGroupRef.current);
    }

    const group = clusterGroupRef.current;
    group.clearLayers();

    // Add markers
    reports.forEach((report) => {
      // Parse coordinates from GEOGRAPHY
      // Supabase returns GEOGRAPHY as GeoJSON-like object or WKT string
      // We handle both cases
      let lat = 0,
        lng = 0;

      const loc = report.obfuscated_location as
        | { type: string; coordinates: [number, number] }
        | string
        | null;

      if (loc && typeof loc === "object" && "coordinates" in loc) {
        // GeoJSON format: coordinates are [lng, lat]
        lng = loc.coordinates[0];
        lat = loc.coordinates[1];
      } else if (typeof loc === "string") {
        // WKT format: POINT(lng lat)
        const match = loc.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/);
        if (match) {
          lng = parseFloat(match[1]);
          lat = parseFloat(match[2]);
        }
      }

      if (!lat || !lng) return;

      const icon = icons[report.category] ?? icons.phone_snatch;

      const marker = L.marker([lat, lng], { icon });

      // Rich popup
      const popupContent = `
        <div style="font-family:system-ui,sans-serif;min-width:220px">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
            <span style="font-size:18px">${getCategoryEmoji(report.category)}</span>
            <span style="font-weight:600;font-size:14px">${getCategoryLabel(report.category)}</span>
            <span style="margin-left:auto;font-size:11px;color:#888">${formatReportTime(report.reported_at)}</span>
          </div>
          <p style="margin:0;font-size:13px;color:#666;line-height:1.4">${report.description.slice(0, 120)}${report.description.length > 120 ? "..." : ""}</p>
          <div style="margin-top:6px;display:flex;gap:4px">
            <span style="background:${report.status === "active" ? "#ef4444" : "#22c55e"};color:#fff;font-size:10px;padding:2px 6px;border-radius:4px;text-transform:capitalize">${report.status}</span>
            ${report.police_report_id ? '<span style="background:#6366f1;color:#fff;font-size:10px;padding:2px 6px;border-radius:4px">👮 Reported</span>' : ""}
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: "custom-popup",
      });

      group.addLayer(marker);
    });

    return () => {
      if (group) {
        map.removeLayer(group);
        clusterGroupRef.current = null;
      }
    };
  }, [map, reports, icons]);

  return null;
}
