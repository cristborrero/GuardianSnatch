"use client";

import dynamic from "next/dynamic";
import type { GuardianMapProps } from "./GuardianMap";

/**
 * Dynamic wrapper for GuardianMap.
 * Leaflet requires browser globals, so we load it client-side only.
 * This is the component you should import in pages.
 */
export const LondonMap = dynamic(
  () => import("./GuardianMap").then((mod) => mod.GuardianMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-lg bg-muted/50">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">Loading map...</p>
        </div>
      </div>
    ),
  },
);

export type { GuardianMapProps };
