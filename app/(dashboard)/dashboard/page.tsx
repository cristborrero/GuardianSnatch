"use client";

import { useState, useMemo } from "react";
import {
  PlusCircle,
  Bell,
  TrendingUp,
  SidebarIcon,
  AlertTriangle,
  Footprints,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LondonMap } from "@/components/map/LondonMap";
import { ReportFilters } from "@/components/reports/ReportFilters";
import { useReports } from "@/hooks/useReports";
import { useHotspots } from "@/hooks/useHotspots";
import { useAlerts } from "@/hooks/useAlerts";
import { TopContributors } from "@/components/dashboard/top-contributors";
import { useWalkingMode } from "@/components/providers/walking-mode-provider";
import { cn } from "@/lib/utils";
import type { ReportCategory } from "@/types/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [filters, setFilters] = useState<{
    category: ReportCategory | null;
    hours: number | null;
  }>({ category: null, hours: null });

  // Fetch data
  const { reports, loading: reportsLoading } = useReports({
    limit: 200,
    category: filters.category,
    hours: filters.hours,
  });
  const { hotspots } = useHotspots();
  const { alerts: recentAlerts } = useAlerts({ hours: 24 });
  const walkingMode = useWalkingMode();

  const unreadAlertCount = recentAlerts.filter((a) => !a.read).length;

  // Watch zones (placeholder for now - will be fetched from user's zones)
  const watchZones = useMemo(() => [], []);

  // Stats derived from reports
  const stats = useMemo(() => {
    const now = new Date();
    const today = reports.filter(
      (r) => new Date(r.reported_at).toDateString() === now.toDateString(),
    ).length;
    const active = reports.filter((r) => r.status === "active").length;
    return { today, active };
  }, [reports]);

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Main Map Area */}
      <div className="relative flex-1">
        {reportsLoading ? (
          <div className="flex h-full items-center justify-center bg-muted/20">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="mt-3 text-sm text-muted-foreground">
                Loading incidents...
              </p>
            </div>
          </div>
        ) : (
          <LondonMap
            reports={reports}
            hotspots={hotspots}
            watchZones={watchZones}
            height="100%"
            showFab
            onFabClick={() => router.push("/dashboard/report")}
          />
        )}

        {/* Top bar overlay */}
        <div className="absolute left-3 right-3 top-3 z-10 flex items-center gap-2">
          {/* Filters */}
          <ReportFilters
            onChange={(f) =>
              setFilters({
                category: f.category,
                hours: f.hours,
              })
            }
          />

          {/* Stats badges */}
          <div className="hidden items-center gap-2 sm:flex">
            <Badge variant="secondary" className="gap-1.5">
              <TrendingUp className="h-3 w-3" />
              {stats.today} today
            </Badge>
            <Badge variant="secondary" className="gap-1.5">
              <Bell className="h-3 w-3" />
              {stats.active} active
            </Badge>
            {unreadAlertCount > 0 && (
              <Badge
                variant="destructive"
                className="gap-1.5 animate-pulse"
              >
                <AlertTriangle className="h-3 w-3" />
                {unreadAlertCount} alert{unreadAlertCount !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>

          <div className="flex-1" />

          {/* Toggle right panel */}
          <Button
            variant="outline"
            size="icon"
            className="hidden lg:flex"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <SidebarIcon className="h-4 w-4" />
          </Button>
        </div>

        {/* FAB for mobile - Report */}
        <button
          onClick={() => router.push("/dashboard/report")}
          className="fixed bottom-6 right-6 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 lg:hidden"
          aria-label="Report Incident"
        >
          <PlusCircle className="h-7 w-7" />
        </button>
      </div>

      {/* Right Panel (desktop) */}
      <aside
        className={cn(
          "hidden w-80 border-l border-border/40 bg-background transition-all duration-200 lg:block",
          sidebarOpen ? "block" : "w-0 overflow-hidden border-0",
        )}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="border-b border-border/40 px-4 py-3">
            <h3 className="text-sm font-semibold">Quick Stats</h3>
          </div>

          {/* Stats */}
          <div className="space-y-3 p-4">
            <Card className="p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Reports today
                </span>
                <span className="text-2xl font-bold">{stats.today}</span>
              </div>
            </Card>
            <Card className="p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Active alerts
                </span>
                <span className="text-2xl font-bold text-destructive">
                  {stats.active}
                </span>
              </div>
            </Card>
            <Card className="p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Hotspot zones
                </span>
                <span className="text-2xl font-bold text-warning-500">
                  {hotspots.length}
                </span>
              </div>
            </Card>
          </div>

          {/* Walking Mode */}
          <div className="border-t border-border/40 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Footprints className={cn(
                  "h-4 w-4",
                  walkingMode.isActive ? "text-green-500" : "text-muted-foreground",
                )} />
                <span className="text-xs font-medium">
                  {walkingMode.isActive ? "Walking Mode Active" : "Walking Mode"}
                </span>
              </div>
              {walkingMode.isActive ? (
                <Badge variant="outline" className="text-[10px] font-mono text-green-600 border-green-500/30">
                  {walkingMode.formatTime()}
                </Badge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => walkingMode.startWalkingMode(30)}
                >
                  Start
                </Button>
              )}
            </div>
          </div>

          {/* Recent alerts section */}
          <div className="border-t border-border/40">
            <div className="flex items-center justify-between px-4 py-2">
              <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Recent Alerts
              </h4>
              {unreadAlertCount > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  {unreadAlertCount} unread
                </Badge>
              )}
            </div>
            <div className="max-h-48 overflow-y-auto px-4 pb-2">
              {recentAlerts.length > 0 ? (
                <div className="space-y-1.5">
                  {recentAlerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border p-2 text-sm",
                        alert.read
                          ? "border-border/30"
                          : "border-primary/20 bg-primary/5",
                      )}
                    >
                      <span className="mt-0.5 shrink-0 text-xs">
                        {alert.severity === "critical" || alert.severity === "high"
                          ? "🔴"
                          : alert.severity === "medium"
                            ? "🟡"
                            : "🔵"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "truncate text-xs",
                            !alert.read && "font-semibold",
                          )}
                        >
                          {alert.title}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                          {formatTimeAgo(alert.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => router.push("/dashboard/alerts")}
                  >
                    View all alerts →
                  </Button>
                </div>
              ) : (
                <p className="text-center text-xs text-muted-foreground py-4">
                  No recent alerts
                </p>
              )}
            </div>
          </div>

          {/* Scrollable content: reports + contributors */}
          <div className="flex-1 overflow-y-auto px-4">
            <h4 className="mb-3 mt-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Recent Reports
            </h4>
            <div className="space-y-2">
              {reports.slice(0, 10).map((report) => (
                <div
                  key={report.id}
                  className="rounded-lg border border-border/50 p-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        report.category === "phone_snatch"
                          ? "destructive"
                          : "secondary"
                      }
                      className="text-[10px]"
                    >
                      {report.category.replace("_", " ")}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatTimeAgo(report.reported_at)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {report.description}
                  </p>
                </div>
              ))}
              {reports.length === 0 && (
                <p className="text-center text-sm text-muted-foreground">
                  No reports yet. Be the first!
                </p>
              )}
            </div>

            <div className="border-t border-border/40 pt-3 mt-3">
              <TopContributors />
            </div>
          </div>

          {/* Report button (sticky bottom) */}
          <div className="border-t border-border/40 p-4">
            <Button
              className="w-full"
              onClick={() => router.push("/dashboard/report")}
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Report Incident
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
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
