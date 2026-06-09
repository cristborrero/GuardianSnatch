"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  MapContainer,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

import { MarkerClusterLayer } from "./MarkerClusterLayer";
import { HotspotLayer } from "./HotspotLayer";
import { WatchZonesLayer } from "./WatchZonesLayer";
import { DraggablePin } from "./DraggablePin";
import { AlertMarkerLayer } from "./AlertMarkerLayer";
import { PredictedRiskOverlay } from "./PredictedRiskOverlay";
import type { ReportRow, HotspotRow, WatchZoneRow } from "@/types/supabase";

// ── Constants ──────────────────────────────────────────────
const LONDON_CENTER: [number, number] = [51.5074, -0.1278];
const DEFAULT_ZOOM = 13;
const MIN_ZOOM = 10;
const MAX_ZOOM = 18;

const TILE_URL =
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN
    ? `https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/{z}/{x}/{y}?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN}`
    : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN
    ? "&copy; Mapbox"
    : "&copy; <a href='https://openstreetmap.org'>OSM</a>";

// ── Fix default marker icon (Leaflet + bundler) ────────────
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = defaultIcon;

// ── Report category icons ──────────────────────────────────
const CATEGORY_ICONS: Record<string, L.DivIcon> = {
  phone_snatch: L.divIcon({
    className: "custom-marker-icon",
    html: `<div style="background:#ef4444;color:#fff;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)">📱</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -20],
  }),
  bike_theft: L.divIcon({
    className: "custom-marker-icon",
    html: `<div style="background:#f59e0b;color:#fff;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)">🚲</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -20],
  }),
  ebike_theft: L.divIcon({
    className: "custom-marker-icon",
    html: `<div style="background:#f97316;color:#fff;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)">⚡</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -20],
  }),
  attempted: L.divIcon({
    className: "custom-marker-icon",
    html: `<div style="background:#8b5cf6;color:#fff;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)">⚠️</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -20],
  }),
  suspicious: L.divIcon({
    className: "custom-marker-icon",
    html: `<div style="background:#6366f1;color:#fff;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)">👁️</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -20],
  }),
};

// ── Props ──────────────────────────────────────────────────

export type GuardianMapProps = {
  reports?: ReportRow[];
  hotspots?: HotspotRow[];
  watchZones?: WatchZoneRow[];
  /** Enable reporting mode with draggable pin */
  reportingMode?: boolean;
  /** Called when pin is dragged to new position */
  onPinPositionChange?: (lat: number, lng: number) => void;
  /** Initial pin position for reporting */
  pinPosition?: [number, number] | null;
  /** Height of the map container */
  height?: string;
  /** Show FAB button for reporting */
  showFab?: boolean;
  onFabClick?: () => void;
  /** Active filters */
  filterCategory?: string | null;
  filterHours?: number | null;
};

// ── Map events handler ─────────────────────────────────────
function MapEventHandler({
  onClick,
}: {
  onClick?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (onClick) {
        onClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

// ── Locate control component ───────────────────────────────
function LocateButton() {
  const map = useMap();

  const handleLocate = useCallback(() => {
    map.locate({ setView: true, maxZoom: 16 });
  }, [map]);

  return (
    <div className="leaflet-bar leaflet-control leaflet-control-custom">
      <button
        onClick={handleLocate}
        className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center bg-white text-lg hover:bg-gray-50 dark:bg-neutral-800 dark:hover:bg-neutral-700"
        title="Find my location"
        aria-label="Find my location"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <line x1="12" y1="2" x2="12" y2="6" />
          <line x1="12" y1="18" x2="12" y2="22" />
          <line x1="2" y1="12" x2="6" y2="12" />
          <line x1="18" y1="12" x2="22" y2="12" />
        </svg>
      </button>
    </div>
  );
}

// ── Main Map Component ─────────────────────────────────────
export function GuardianMap({
  reports = [],
  hotspots = [],
  watchZones = [],
  reportingMode = false,
  onPinPositionChange,
  pinPosition,
  height = "100%",
  filterCategory,
  filterHours,
}: GuardianMapProps) {
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  // Filter reports
  const filteredReports = useMemo(() => {
    let result = reports;

    if (filterCategory) {
      result = result.filter((r) => r.category === filterCategory);
    }

    if (filterHours && filterHours > 0) {
      const cutoff = new Date(Date.now() - filterHours * 60 * 60 * 1000);
      result = result.filter(
        (r) => new Date(r.reported_at) > cutoff,
      );
    }

    return result;
  }, [reports, filterCategory, filterHours]);

  // Filter hotspots
  const filteredHotspots = useMemo(() => {
    const now = new Date();
    return hotspots.filter(
      (h) => new Date(h.expires_at) > now,
    );
  }, [hotspots]);

  return (
    <div style={{ height, width: "100%", position: "relative" }}>
      <MapContainer
        center={LONDON_CENTER}
        zoom={DEFAULT_ZOOM}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
        className="z-0 h-full w-full"
        whenReady={() => setMapReady(true)}
        ref={mapRef}
      >
        <ZoomControl position="bottomright" />

        {/* Tile layer */}
        <TileLayer
          url={TILE_URL}
          attribution={TILE_ATTRIBUTION}
          maxZoom={MAX_ZOOM}
        />

        {/* Map event handler for clicks */}
        <MapEventHandler
          onClick={
            reportingMode
              ? (lat, lng) => onPinPositionChange?.(lat, lng)
              : undefined
          }
        />

        {/* Locate button */}
        <LocateButton />

        {/* Report markers with clustering */}
        {filteredReports.length > 0 && (
          <MarkerClusterLayer
            reports={filteredReports}
            icons={CATEGORY_ICONS}
          />
        )}

        {/* Hotspot layer */}
        {filteredHotspots.length > 0 && (
          <HotspotLayer hotspots={filteredHotspots} />
        )}

        {/* Watch zones */}
        {watchZones.length > 0 && (
          <WatchZonesLayer zones={watchZones} />
        )}

        {/* Alert markers (user's nearby active alerts) */}
        <AlertMarkerLayer />

        {/* AI predicted risk overlay */}
        <PredictedRiskOverlay />

        {/* Draggable pin for reporting */}
        {reportingMode && pinPosition && (
          <DraggablePin
            position={pinPosition}
            onPositionChange={onPinPositionChange}
          />
        )}
      </MapContainer>

      {/* Dark mode map style override */}
      <style jsx global>{`
        .dark .leaflet-layer,
        .dark .leaflet-control-zoom a,
        .dark .leaflet-control-attribution,
        .dark .leaflet-control-custom button {
          filter: invert(90%) hue-rotate(180deg);
        }
        .dark .leaflet-control-zoom a {
          background: #262626 !important;
          color: #e5e5e5 !important;
          border-color: #404040 !important;
        }
        .dark .leaflet-control-attribution {
          background: rgba(38, 38, 38, 0.8) !important;
          color: #a3a3a3 !important;
        }
        .dark .leaflet-popup-content-wrapper {
          background: #262626 !important;
          color: #e5e5e5 !important;
        }
        .dark .leaflet-popup-tip {
          background: #262626 !important;
        }
        .custom-marker-icon {
          background: none !important;
          border: none !important;
        }
        .leaflet-control-custom {
          clear: both;
          margin-top: 4px;
        }
      `}</style>
    </div>
  );
}
