"use client";

import { useEffect, useState, useMemo } from "react";
import { Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { createSupabaseClient } from "@/lib/supabase/client";

type AlertGeoJSON = {
  id: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  message: string;
  location: { coordinates: [number, number] }; // GeoJSON: [lng, lat]
  radius_meters: number;
  created_at: string;
};

/**
 * Shows nearby active alerts as pulsing markers on the map.
 * Fetches from RPC get_nearby_alerts based on current map view.
 */
export function AlertMarkerLayer() {
  const [alerts, setAlerts] = useState<AlertGeoJSON[]>([]);
  const map = useMap();

  useEffect(() => {
    let cancelled = false;

    const fetchAlerts = async () => {
      const center = map.getCenter();
      const supabase = createSupabaseClient();

      const { data, error } = await supabase.rpc(
        "get_nearby_alerts" as never,
        {
          user_lat: center.lat,
          user_lng: center.lng,
          radius_meters: 1000,
        } as never,
      );

      if (error || cancelled) return;
      setAlerts((data ?? []) as unknown as AlertGeoJSON[]);
    };

    // Fetch on mount and on moveend
    fetchAlerts();
    map.on("moveend", fetchAlerts);

    return () => {
      cancelled = true;
      map.off("moveend", fetchAlerts);
    };
  }, [map]);

  return (
    <>
      {alerts.map((alert) => (
        <AlertMarker key={alert.id} alert={alert} />
      ))}
    </>
  );
}

function AlertMarker({ alert }: { alert: AlertGeoJSON }) {
  const [lng, lat] = alert.location.coordinates;
  const icon = useMemo(() => createPulsingIcon(alert.severity), [alert.severity]);

  const severityColors: Record<string, string> = {
    critical: "#dc2626",
    high: "#ea580c",
    medium: "#ca8a04",
    low: "#2563eb",
  };

  const color = severityColors[alert.severity] ?? severityColors.low;

  return (
    <Marker position={[lat, lng]} icon={icon}>
      <Popup>
        <div className="min-w-[200px]">
          <div
            className="mb-1 text-xs font-semibold uppercase tracking-wider"
            style={{ color }}
          >
            {alert.severity} Alert
          </div>
          <h4 className="text-sm font-medium">{alert.title}</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            {alert.message.slice(0, 150)}
          </p>
          <div className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
            <span>⏰ {formatTimeAgo(alert.created_at)}</span>
            <span>📍 {alert.radius_meters}m radius</span>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

function createPulsingIcon(severity: string): L.DivIcon {
  const severityColors: Record<string, string> = {
    critical: "#dc2626",
    high: "#ea580c",
    medium: "#ca8a04",
    low: "#2563eb",
  };
  const color = severityColors[severity] ?? severityColors.low;

  return L.divIcon({
    className: "alert-marker-icon",
    html: `
      <div style="position:relative;width:24px;height:24px">
        <div style="
          position:absolute;inset:0;border-radius:50%;
          background:${color};opacity:0.3;
          animation:pulse 2s infinite;
        "></div>
        <div style="
          position:absolute;inset:3px;border-radius:50%;
          background:${color};border:2px solid white;
          box-shadow:0 0 4px rgba(0,0,0,0.3);
        "></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -16],
  });
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
