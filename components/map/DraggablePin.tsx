"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

// ── Props ──────────────────────────────────────────────────

type DraggablePinProps = {
  position: [number, number];
  onPositionChange?: (lat: number, lng: number) => void;
};

// ── Custom draggable icon ──────────────────────────────────

const pinIcon = L.divIcon({
  className: "report-pin",
  html: `
    <div style="position:relative;width:40px;height:40px">
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);
        width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;
        border-top:16px solid #6366f1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3))">
      </div>
      <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);
        width:20px;height:20px;border-radius:50%;background:#6366f1;
        display:flex;align-items:center;justify-content:center;
        color:#fff;font-size:12px;border:2px solid #fff">
        📍
      </div>
    </div>
  `,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

// ── Component ──────────────────────────────────────────────

export function DraggablePin({ position, onPositionChange }: DraggablePinProps) {
  const map = useMap();
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!map) return;

    // Remove previous marker
    if (markerRef.current) {
      markerRef.current.remove();
    }

    // Create draggable marker
    const marker = L.marker(position, {
      icon: pinIcon,
      draggable: true,
      autoPan: true,
      autoPanSpeed: 50,
    });

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onPositionChange?.(pos.lat, pos.lng);
    });

    marker.addTo(map);
    markerRef.current = marker;

    return () => {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
    };
  }, [map, position, onPositionChange]);

  // Update position if it changes externally
  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
    }
  }, [position]);

  return null;
}
