"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Bell,
  Shield,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
  Footprints,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { completeOnboarding } from "@/actions/onboarding";

type Step = "welcome" | "location" | "notifications" | "watchzone" | "walking" | "done";

const STEPS: Step[] = ["welcome", "location", "notifications", "watchzone", "walking", "done"];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<Step>("welcome");
  const [loading, setLoading] = useState(false);

  const stepIndex = STEPS.indexOf(currentStep);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

  const handleNext = useCallback(() => {
    const nextIndex = Math.min(stepIndex + 1, STEPS.length - 1);
    setCurrentStep(STEPS[nextIndex]);
  }, [stepIndex]);

  const handleBack = useCallback(() => {
    const prevIndex = Math.max(stepIndex - 1, 0);
    setCurrentStep(STEPS[prevIndex]);
  }, [stepIndex]);

  const handleFinish = useCallback(async () => {
    setLoading(true);
    try {
      await completeOnboarding();
    } catch {
      // Redirect even if the action fails silently
    } finally {
      router.push("/dashboard");
      setLoading(false);
    }
  }, [router]);

  const stepContent = (): { title: string; subtitle: string; content: React.ReactNode } => {
    switch (currentStep) {
      case "welcome":
        return {
          title: "Welcome to GuardianSnatch",
          subtitle: "Let's get you set up in 3 quick steps",
          content: (
            <div className="space-y-6">
              <div className="rounded-lg bg-primary/5 border border-primary/10 p-4">
                <h3 className="font-medium text-sm flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Community-Powered Theft Prevention
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Join your neighbors in making London safer. Report incidents,
                  get real-time alerts, and stay ahead of thieves with AI-powered predictions.
                </p>
              </div>
              <div className="space-y-3">
                <FeatureCard icon={MapPin} title="Report incidents" desc="Quick 3-step report with map pin" />
                <FeatureCard icon={Bell} title="Real-time alerts" desc="Instant notifications for your area" />
                <FeatureCard icon={Footprints} title="Walking mode" desc="Extra protection when you're out" />
              </div>
            </div>
          ),
        };

      case "location":
        return {
          title: "Enable Location",
          subtitle: "We'll show incidents near you",
          content: (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <MapPin className="h-10 w-10 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                Allow location access to see nearby incidents and get relevant alerts.
                Your exact location is never shared — coordinates are obfuscated for privacy.
              </p>
              <Button
                className="w-full"
                onClick={() => {
                  if ("geolocation" in navigator) {
                    navigator.geolocation.getCurrentPosition(
                      () => handleNext(),
                      () => handleNext(), // Skip if denied
                    );
                  } else {
                    handleNext();
                  }
                }}
              >
                Enable Location
              </Button>
              <button
                onClick={handleNext}
                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Skip for now
              </button>
            </div>
          ),
        };

      case "notifications":
        return {
          title: "Enable Notifications",
          subtitle: "Get instant alerts for incidents near you",
          content: (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <Bell className="h-10 w-10 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                We&apos;ll send you instant alerts when a theft is reported near your
                watch zones. You can customize notification types in Settings.
              </p>
              <div className="flex flex-col gap-2">
                <Button
                  className="w-full"
                  onClick={async () => {
                    if ("Notification" in window) {
                      await Notification.requestPermission();
                    }
                    handleNext();
                  }}
                >
                  Enable Notifications
                </Button>
                <Button variant="outline" className="w-full" onClick={handleNext}>
                  Skip for now
                </Button>
              </div>
            </div>
          ),
        };

      case "watchzone":
        return {
          title: "Create Your First Watch Zone",
          subtitle: "Get alerted when incidents happen nearby",
          content: (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <Shield className="h-10 w-10 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                Watch zones are areas you care about — your home, work, or
                regular commute route. We&apos;ll alert you when thefts occur nearby.
              </p>
              <Button className="w-full" onClick={handleNext}>
                Set Up on Map
              </Button>
              <button
                onClick={handleNext}
                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Do this later
              </button>
            </div>
          ),
        };

      case "walking":
        return {
          title: "Walking / Cycling Mode",
          subtitle: "Extra protection when you're out",
          content: (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <Footprints className="h-10 w-10 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                When you&apos;re walking or cycling, activate Walking Mode for
                more aggressive alerts — expanded radius, louder sounds,
                and priority notifications. It auto-deactivates after 30 min.
              </p>
              <div className="flex flex-col gap-2">
                <Button
                  className="w-full"
                  onClick={() => {
                    localStorage.setItem(
                      "guardiansnatch_walking_mode",
                      JSON.stringify({
                        endTime: Date.now() + 5 * 60 * 1000,
                        config: {
                          durationMinutes: 5,
                          aggressiveAlerts: true,
                          shareLocation: false,
                        },
                      }),
                    );
                    handleNext();
                  }}
                >
                  Try Now (5 min)
                </Button>
                <Button variant="outline" className="w-full" onClick={handleNext}>
                  Skip tutorial
                </Button>
              </div>
            </div>
          ),
        };

      case "done":
        return {
          title: "You're All Set!",
          subtitle: "Start exploring your community",
          content: (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
                <Check className="h-10 w-10 text-green-500" />
              </div>
              <p className="text-sm text-muted-foreground">
                You&apos;re ready to protect what&apos;s yours and help your community.
                Head to the dashboard to see what&apos;s happening near you.
              </p>
              <Button
                className="w-full gap-2"
                onClick={handleFinish}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Shield className="h-4 w-4" />
                )}
                Go to Dashboard
              </Button>
            </div>
          ),
        };
    }
  };

  const { title, subtitle, content } = stepContent();

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gradient-to-b from-background via-background to-muted/30 p-4">
      <Card className="w-full max-w-md p-6">
        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Step {stepIndex + 1} of {STEPS.length}
            </span>
            <button
              onClick={handleFinish}
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Skip all
            </button>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="min-h-[320px]">
          <div className="mb-6">
            <h1 className="text-xl font-bold">{title}</h1>
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          </div>
          {content}
        </div>

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between">
          {stepIndex > 0 ? (
            <Button variant="ghost" size="sm" onClick={handleBack}>
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {currentStep !== "done" &&
           currentStep !== "location" &&
           currentStep !== "notifications" &&
           currentStep !== "watchzone" &&
           currentStep !== "walking" && (
            <Button size="sm" onClick={handleNext}>
              Get Started
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }: { icon: React.ElementType; title: string; desc: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/40 p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/5">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
