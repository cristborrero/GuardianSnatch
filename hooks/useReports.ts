"use client";

import { useState, useEffect, useCallback } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { ReportRow } from "@/types/supabase";

type UseReportsOptions = {
  limit?: number;
  category?: string | null;
  hours?: number | null;
};

/**
 * Hook to fetch public theft reports.
 * Uses TanStack Query-like pattern but lightweight.
 */
export function useReports(options: UseReportsOptions = {}) {
  const { limit = 200, category, hours } = options;
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseClient();
      let query = supabase
        .from("reports")
        .select("*")
        .in("status", ["active", "verified"])
        .order("reported_at", { ascending: false })
        .limit(limit);

      if (category) {
        query = query.eq("category", category);
      }

      if (hours && hours > 0) {
        const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
        query = query.gte("reported_at", cutoff);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;
      setReports((data ?? []) as unknown as ReportRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch reports");
    } finally {
      setLoading(false);
    }
  }, [limit, category, hours]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Realtime subscription for new reports
  useEffect(() => {
    const supabase = createSupabaseClient();
    const channel = supabase
      .channel("reports-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "reports",
          filter: "status=in.(active,verified)",
        },
        () => {
          // Refetch when a new report comes in
          fetchReports();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchReports]);

  return { reports, loading, error, refetch: fetchReports };
}
