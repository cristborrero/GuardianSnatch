"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { WatchZoneRow } from "@/types/supabase";

// ── Props ──────────────────────────────────────────────────

type WatchZonesLayerProps = {
  zones: WatchZoneRow[];
};

// ── Component ──────────────────────────────────────────────

export function WatchZonesLayer({ zones }: WatchZonesLayerProps) {
  const map = useMap();
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!map) return;

    if (!layerRef.current) {
      layerRef.current = L.layerGroup().addTo(map);
    }

    const group = layerRef.current;
    group.clearLayers();

    zones.forEach((zone) => {
      // Parse coordinates
      let lat = 0,
        lng = 0;
      const loc = zone.location as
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

      // Dashed circle for watch zone
      const circle = L.circle([lat, lng], {
        radius: zone.radius_meters,
        color: "#6366f1",
        fillColor: "#6366f1",
        fillOpacity: 0.08,
        weight: 2,
        opacity: 0.5,
        dashArray: "8 8",
      });

      // Center marker
      const marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: "watch-zone-marker",
          html: `<div style="background:#6366f1;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;border:2px solid #fff">👁</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      });

      circle.bindPopup(`
        <div style="font-family:system-ui,sans-serif;min-width:160px">
          <div style="font-weight:600;font-size:14px">${zone.name}</div>
          <p style="margin:4px 0 0;font-size:12px;color:#666">
            Radius: ${zone.radius_meters}m<br/>
            ${zone.active ? "🟢 Active" : "🔴 Inactive"}
          </p>
        </div>
      `);

      group.addLayer(circle);
      group.addLayer(marker);
    });

    return () => {
      if (group) {
        group.clearLayers();
      }
    };
  }, [map, zones]);

  return null;
}
