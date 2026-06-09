"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";

/**
 * Checks if the user has completed onboarding.
 * If not, redirects to /dashboard/onboarding.
 *
 * Only runs on dashboard pages (not the onboarding page itself).
 */
export function OnboardingCheck() {
  const { profile, isLoading, isAuthenticated } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (checked || isLoading) return;

    // Only check once we have profile data
    if (isAuthenticated && profile !== null) {
      setChecked(true);

      const onboarded = profile.onboarded;
      const isOnboardingPage = pathname === "/dashboard/onboarding";

      if (!onboarded && !isOnboardingPage) {
        router.replace("/dashboard/onboarding");
      }
    }
  }, [profile, isLoading, isAuthenticated, pathname, router, checked]);

  return null;
}
