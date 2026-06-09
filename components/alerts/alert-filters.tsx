"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { AlertFilters } from "@/hooks/useAlerts";

type AlertFiltersBarProps = {
  filters: AlertFilters;
  onFiltersChange: (filters: AlertFilters) => void;
};

const SEVERITY_OPTIONS = [
  { value: "all", label: "All Severities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const TYPE_OPTIONS = [
  { value: "all", label: "All Types" },
  { value: "new_report", label: "New Report" },
  { value: "hotspot", label: "Hotspot" },
  { value: "zone_risk_change", label: "Risk Change" },
  { value: "preventive", label: "Preventive" },
];

const TIME_OPTIONS = [
  { value: "0", label: "All Time" },
  { value: "1", label: "Last Hour" },
  { value: "6", label: "Last 6 Hours" },
  { value: "24", label: "Last 24 Hours" },
  { value: "72", label: "Last 3 Days" },
  { value: "168", label: "Last Week" },
];

const READ_OPTIONS = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread Only" },
  { value: "read", label: "Read Only" },
];

export function AlertFiltersBar({
  filters,
  onFiltersChange,
}: AlertFiltersBarProps) {
  const hasActiveFilters =
    filters.severity != null ||
    filters.type != null ||
    filters.hours != null ||
    filters.read != null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Quick severity filter chips */}
      <div className="flex flex-wrap gap-1">
        {SEVERITY_OPTIONS.slice(0, 3).map((opt) => (
          <Button
            key={opt.value}
            variant={
              filters.severity === opt.value ||
              (opt.value === "all" && !filters.severity)
                ? "default"
                : "outline"
            }
            size="sm"
            className="h-8 text-xs"
            onClick={() =>
              onFiltersChange({
                ...filters,
                severity: opt.value === "all" ? null : opt.value,
              })
            }
          >
            {opt.label}
          </Button>
        ))}
      </div>

      {/* Advanced filter popover */}
      <Popover>
        <PopoverTrigger
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground",
            hasActiveFilters && "border-primary text-primary",
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
        </PopoverTrigger>
        <PopoverContent className="w-60 space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Type</label>
            <Select
              value={filters.type ?? "all"}
              onValueChange={(val) =>
                onFiltersChange({
                  ...filters,
                  type: val === "all" ? null : val,
                })
              }
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Time Range</label>
            <Select
              value={String(filters.hours ?? 0)}
              onValueChange={(val) =>
                onFiltersChange({
                  ...filters,
                  hours: Number(val) || null,
                })
              }
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIME_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Status</label>
            <Select
              value={
                filters.read === null || filters.read === undefined
                  ? "all"
                  : filters.read
                    ? "read"
                    : "unread"
              }
              onValueChange={(val) =>
                onFiltersChange({
                  ...filters,
                  read: val === "all" ? null : val === "read" ? true : false,
                })
              }
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {READ_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-full text-xs text-muted-foreground"
              onClick={() =>
                onFiltersChange({
                  severity: null,
                  type: null,
                  hours: null,
                  read: null,
                })
              }
            >
              Clear Filters
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
