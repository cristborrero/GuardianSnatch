"use client";

import { useState, useEffect, useCallback } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { HotspotRow } from "@/types/supabase";

/**
 * Hook to fetch active theft hotspots.
 */
export function useHotspots() {
  const [hotspots, setHotspots] = useState<HotspotRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHotspots = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseClient();
      const { data, error: fetchError } = await supabase
        .from("hotspots")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("predicted_risk_score", { ascending: false })
        .limit(50);

      if (fetchError) throw fetchError;

      setHotspots((data ?? []) as unknown as HotspotRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch hotspots");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHotspots();
  }, [fetchHotspots]);

  return { hotspots, loading, error, refetch: fetchHotspots };
}
