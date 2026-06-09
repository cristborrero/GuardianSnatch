"use client";

import { useState, useEffect, useCallback } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";

/**
 * Hook to track unread alert count with realtime updates.
 *
 * - Initial fetch on mount
 * - Subscribes to INSERT/UPDATE on alerts for the current user
 * - Returns real-time count
 */
export function useUnreadCount() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const supabase = createSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { count } = await supabase
        .from("alerts")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("read", false);

      setUnreadCount(count ?? 0);
    } catch {
      // Silently fail — will retry on next event
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // Realtime subscription: listen for new alerts and read status changes
  useEffect(() => {
    const supabase = createSupabaseClient();
    let userChannel: ReturnType<typeof supabase.channel>;

    const setupRealtime = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      userChannel = supabase.channel(`alerts-unread-${user.id}`);

      // Listen for new alerts (INSERT)
      userChannel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "alerts",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          setUnreadCount((prev) => prev + 1);
        },
      );

      // Listen for read status changes (UPDATE)
      userChannel.on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "alerts",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newRecord = payload.new as { read: boolean };
          if (newRecord.read === true) {
            // Refetch to get accurate count
            fetchUnreadCount();
          }
        },
      );

      // Listen for DELETEs
      userChannel.on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "alerts",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchUnreadCount();
        },
      );

      userChannel.subscribe();
    };

    setupRealtime();

    return () => {
      if (userChannel) {
        supabase.removeChannel(userChannel);
      }
    };
  }, [fetchUnreadCount]);

  return { unreadCount, loading, refetch: fetchUnreadCount };
}
