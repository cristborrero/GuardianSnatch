"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Map,
  PlusCircle,
  Bell,
  Shield,
  Settings,
  ChevronLeft,
  History,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUnreadCount } from "@/hooks/useUnreadCount";
import { AlertBadge } from "@/components/alerts/alert-badge";

type NavItemConfig = {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: "alerts";
};

const navItems: NavItemConfig[] = [
  { href: "/dashboard", label: "Live Map", icon: Map },
  { href: "/dashboard/report", label: "Report Incident", icon: PlusCircle },
  { href: "/dashboard/my-reports", label: "My Reports", icon: History },
  { href: "/dashboard/watch-zones", label: "Watch Zones", icon: Shield },
  { href: "/dashboard/alerts", label: "Alerts", icon: Bell, badge: "alerts" },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

type DashboardSidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function DashboardSidebar({
  collapsed,
  onToggle,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const { unreadCount } = useUnreadCount();

  return (
    <aside
      className={cn(
        "fixed left-0 top-16 z-30 flex h-[calc(100vh-4rem)] flex-col border-r border-border/40 bg-background transition-all duration-200",
        collapsed ? "w-16" : "w-60",
      )}
    >
      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="flex h-10 items-center justify-center border-b border-border/40"
      >
        <ChevronLeft
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            collapsed && "rotate-180",
          )}
        />
      </button>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              title={collapsed ? item.label : undefined}
            >
              <span className="relative">
                <Icon className="h-5 w-5 shrink-0" />
                {item.badge === "alerts" && unreadCount > 0 && (
                  <AlertBadge count={unreadCount} />
                )}
              </span>
              <span
                className={cn(
                  "overflow-hidden text-nowrap transition-all",
                  collapsed && "w-0 opacity-0",
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-border/40 p-2">
        {!collapsed && (
          <p className="px-3 text-xs text-muted-foreground">
            GuardianSnatch v0.1
          </p>
        )}
      </div>
    </aside>
  );
}
