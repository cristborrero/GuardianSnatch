"use client";

import { useEffect, useState } from "react";
import { Trophy, Medal, Loader2 } from "lucide-react";
import { createSupabaseClient } from "@/lib/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type Contributor = {
  user_id: string;
  report_count: number;
  full_name: string | null;
};

const MEDAL_COLORS = ["text-amber-500", "text-gray-400", "text-amber-700"];

/**
 * Top Contributors leaderboard.
 * Shows users who have reported the most incidents.
 */
export function TopContributors() {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContributors = async () => {
      try {
        const supabase = createSupabaseClient();

        // Step 1: Get report counts per user (only active/verified)
        const { data: reportData } = await supabase
          .from("reports")
          .select("user_id")
          .in("status", ["active", "verified"]);

        if (!reportData || reportData.length === 0) {
          setLoading(false);
          return;
        }

        // Step 2: Count reports per user
        const counts: Record<string, number> = {};
        for (const row of reportData as Array<{ user_id: string }>) {
          counts[row.user_id] = (counts[row.user_id] ?? 0) + 1;
        }

        // Step 3: Get top 10 user IDs
        const topUserIds = Object.entries(counts)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 10)
          .map(([id]) => id);

        // Step 4: Fetch profiles for top contributors
        const { data: profileData } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", topUserIds);

        const profileMap = new Map(
          ((profileData ?? []) as Array<{ id: string; full_name: string | null }>)
            .map((p) => [p.id, p.full_name]),
        );

        // Step 5: Build sorted contributor list
        const sorted = topUserIds
          .map((id) => ({
            user_id: id,
            report_count: counts[id],
            full_name: profileMap.get(id) ?? "Anonymous",
          }))
          .sort((a, b) => b.report_count - a.report_count);

        setContributors(sorted);
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    };

    fetchContributors();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (contributors.length === 0) {
    return (
      <div className="py-6 text-center">
        <Trophy className="mx-auto h-8 w-8 text-muted-foreground/30" />
        <p className="mt-2 text-xs text-muted-foreground">
          No reports yet. Be the first contributor!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Trophy className="h-4 w-4 text-amber-500" />
        <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Top Contributors
        </h4>
      </div>
      <div className="space-y-1">
        {contributors.map((c, i) => (
          <div
            key={c.user_id}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/50"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center">
              {i < 3 ? (
                <Medal
                  className={cn("h-4 w-4", MEDAL_COLORS[i])}
                />
              ) : (
                <span className="text-xs text-muted-foreground">
                  {i + 1}
                </span>
              )}
            </span>
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-[10px]">
                {c.full_name?.slice(0, 2).toUpperCase() ?? "A"}
              </AvatarFallback>
            </Avatar>
            <span className="flex-1 truncate text-xs">{c.full_name}</span>
            <span className="text-xs font-medium text-muted-foreground">
              {c.report_count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
