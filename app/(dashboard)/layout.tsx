"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { AuthGuard } from "@/components/layout/auth-guard";
import { OnboardingCheck } from "@/components/layout/onboarding-check";
import { WalkingModeBanner } from "@/components/layout/walking-mode-banner";
import { PwaInstallPrompt } from "@/components/layout/pwa-install-prompt";
import { WalkingModeProvider } from "@/components/providers/walking-mode-provider";
import { useRealtimeAlerts } from "@/hooks/useRealtimeAlerts";
import { cn } from "@/lib/utils";

/**
 * Dashboard layout with collapsible sidebar.
 * The report page hides the sidebar for full-screen map.
 *
 * Activates realtime alert subscriptions for all dashboard pages.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isReportPage = pathname === "/dashboard/report";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Activate realtime alerts globally in the dashboard
  useRealtimeAlerts({ toasts: true, sound: true });

  return (
    <AuthGuard>
      <OnboardingCheck />
      <PwaInstallPrompt />
      <WalkingModeProvider>
        <div className="flex min-h-[calc(100vh-4rem)]">
        {!isReportPage && (
          <DashboardSidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          />
        )}

        <main
          className={cn(
            "flex-1 transition-all duration-200",
            !isReportPage && (sidebarCollapsed ? "ml-16" : "ml-60"),
          )}
        >
          {/* Walking mode banner at top of dashboard */}
          {!isReportPage && <WalkingModeBanner />}
          {children}
        </main>
      </div>
      </WalkingModeProvider>
    </AuthGuard>
  );
}
