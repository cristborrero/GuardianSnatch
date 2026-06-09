"use client";

import { useState, useEffect, useCallback } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";
import type { AlertRow } from "@/types/supabase";

export type AlertFilters = {
  severity?: string | null;
  type?: string | null;
  hours?: number | null;
  read?: boolean | null;
};

/**
 * Hook to fetch, filter, and manage user alerts.
 */
export function useAlerts(initialFilters: AlertFilters = {}) {
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AlertFilters>(initialFilters);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let query = supabase
        .from("alerts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);

      if (filters.severity) {
        query = query.eq("severity", filters.severity);
      }
      if (filters.type) {
        query = query.eq("type", filters.type);
      }
      if (filters.hours && filters.hours > 0) {
        const cutoff = new Date(
          Date.now() - filters.hours * 60 * 60 * 1000,
        ).toISOString();
        query = query.gte("created_at", cutoff);
      }
      if (filters.read !== null && filters.read !== undefined) {
        query = query.eq("read", filters.read);
      }

      const { data, error: fetchError } = await query;
      if (fetchError) throw fetchError;
      setAlerts((data ?? []) as unknown as AlertRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch alerts");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  /** Mark a single alert as read */
  const markAsRead = useCallback(async (alertId: string) => {
    const supabase = createSupabaseClient();
    await supabase
      .from("alerts")
      .update({ read: true } as never)
      .eq("id", alertId);

    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, read: true } : a)),
    );
  }, []);

  /** Mark all alerts as read */
  const markAllAsRead = useCallback(async () => {
    const supabase = createSupabaseClient();
    await supabase.rpc("mark_all_alerts_read");

    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  /** Delete / dismiss an alert */
  const dismissAlert = useCallback(async (alertId: string) => {
    const supabase = createSupabaseClient();
    await supabase.from("alerts").delete().eq("id", alertId);

    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return {
    alerts,
    loading,
    error,
    filters,
    setFilters,
    refetch: fetchAlerts,
    markAsRead,
    markAllAsRead,
    dismissAlert,
  };
}
