"use client";

import { useState } from "react";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ReportCategory } from "@/types/supabase";

type FilterValues = {
  category: ReportCategory | null;
  hours: number | null;
};

type ReportFiltersProps = {
  onChange: (filters: FilterValues) => void;
};

const CATEGORIES: { value: ReportCategory; label: string; emoji: string }[] = [
  { value: "phone_snatch", label: "Phone Snatch", emoji: "📱" },
  { value: "bike_theft", label: "Bike Theft", emoji: "🚲" },
  { value: "ebike_theft", label: "E-Bike", emoji: "⚡" },
  { value: "attempted", label: "Attempted", emoji: "⚠️" },
  { value: "suspicious", label: "Suspicious", emoji: "👁️" },
];

const TIME_RANGES = [
  { value: 1, label: "1h" },
  { value: 6, label: "6h" },
  { value: 24, label: "24h" },
  { value: 72, label: "3d" },
  { value: 168, label: "7d" },
] as const;

export function ReportFilters({ onChange }: ReportFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({
    category: null,
    hours: null,
  });

  const hasActiveFilters = filters.category !== null || filters.hours !== null;

  const updateFilter = (partial: Partial<FilterValues>) => {
    const next = { ...filters, ...partial };
    setFilters(next);
    onChange(next);
  };

  const clearFilters = () => {
    const cleared = { category: null, hours: null };
    setFilters(cleared);
    onChange(cleared);
  };

  return (
    <div className="relative">
      {/* Toggle button */}
      <Button
        variant="outline"
        size="sm"
        className="relative"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Filter className="mr-1.5 h-4 w-4" />
        Filters
        {hasActiveFilters && (
          <Badge
            variant="default"
            className="ml-1.5 h-5 px-1.5 text-[10px]"
          >
            {(filters.category ? 1 : 0) + (filters.hours ? 1 : 0)}
          </Badge>
        )}
      </Button>

      {/* Dropdown panel */}
      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-lg border border-border bg-popover p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Filters</h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
                Clear all
              </button>
            )}
          </div>

          {/* Category filter */}
          <div className="mb-4">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Type
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() =>
                    updateFilter({
                      category:
                        filters.category === cat.value ? null : cat.value,
                    })
                  }
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    filters.category === cat.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time filter */}
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Time range
            </p>
            <div className="flex gap-1.5">
              {TIME_RANGES.map((range) => (
                <button
                  key={range.value}
                  onClick={() =>
                    updateFilter({
                      hours:
                        filters.hours === range.value ? null : range.value,
                    })
                  }
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    filters.hours === range.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
