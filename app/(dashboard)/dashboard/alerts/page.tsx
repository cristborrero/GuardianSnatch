"use client";

import { useState } from "react";
import {
  Bell,
  Shield,
  CheckCheck,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { useAlerts } from "@/hooks/useAlerts";
import { AlertItem } from "@/components/alerts/alert-item";
import { AlertFiltersBar } from "@/components/alerts/alert-filters";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function AlertsPage() {
  const {
    alerts,
    loading,
    error,
    filters,
    setFilters,
    refetch,
    markAsRead,
    markAllAsRead,
    dismissAlert,
  } = useAlerts();

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Alerts</h1>
            <p className="text-sm text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} unread alert${unreadCount !== 1 ? "s" : ""}`
                : "No unread alerts"}
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2 text-xs"
            onClick={markAllAsRead}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      <Separator />

      {/* Filters */}
      <AlertFiltersBar filters={filters} onFiltersChange={setFilters} />

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center py-12 text-center">
          <AlertTriangle className="h-12 w-12 text-destructive/50" />
          <p className="mt-4 font-medium text-destructive">Error loading alerts</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={refetch}>
            Try Again
          </Button>
        </div>
      ) : alerts.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Shield className="h-16 w-16 text-muted-foreground/30" />
          <h2 className="mt-4 text-lg font-semibold">All clear!</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            No alerts match your current filters. Add watch zones in your
            settings to get notified about incidents near you.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-6"
            onClick={() => (window.location.href = "/dashboard/watch-zones")}
          >
            Manage Watch Zones
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <AlertItem
              key={alert.id}
              alert={alert}
              onMarkRead={markAsRead}
              onDismiss={dismissAlert}
            />
          ))}
        </div>
      )}

      {/* "Estoy en esta zona" quick action — shown when there are active high-severity alerts */}
      {alerts.some((a) => !a.read && (a.severity === "high" || a.severity === "critical")) && (
        <div className="sticky bottom-4 rounded-lg border border-destructive/20 bg-destructive/5 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <p className="text-sm font-medium">
                Active alerts in your area
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-destructive/30 text-destructive hover:bg-destructive/10"
              onClick={() => {
                window.location.href = "/dashboard?focus=alerts";
              }}
            >
              View on Map
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
