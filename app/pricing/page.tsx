"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  X,
  Shield,
  Sparkles,
  Crown,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { checkoutAction } from "@/actions/stripe";
import { useAuth } from "@/components/layout/auth-provider";
import { cn } from "@/lib/utils";

// ── Plans Configuration ────────────────────────────────────

const PLANS = [
  {
    id: "free",
    name: "Free",
    subtitle: "For getting started",
    price: 0,
    priceLabel: "/mo",
    icon: Shield,
    description: "Basic community protection",
    btnText: "Get Started",
    btnVariant: "outline" as const,
    features: [
      { text: "3 reports per month", included: true },
      { text: "1 watch zone", included: true },
      { text: "Basic alerts", included: true },
      { text: "48h alert history", included: true },
      { text: "Community map access", included: true },
      { text: "AI risk prediction", included: false },
      { text: "Report export", included: false },
      { text: "Priority alerts", included: false },
    ],
  },
  {
    id: "premium_monthly",
    name: "Premium",
    subtitle: "For active protectors",
    price: 4.99,
    priceLabel: "/mo",
    icon: Sparkles,
    popular: true,
    description: "Everything you need for daily safety",
    btnText: "Subscribe",
    btnVariant: "default" as const,
    yearlyId: "premium_yearly",
    yearlyPrice: 49.99,
    features: [
      { text: "Unlimited reports", included: true },
      { text: "5 watch zones", included: true },
      { text: "Advanced alerts", included: true },
      { text: "Unlimited alert history", included: true },
      { text: "Community map access", included: true },
      { text: "90-day data retention", included: true },
      { text: "AI risk prediction", included: false },
      { text: "Report export", included: false },
      { text: "Priority alerts", included: false },
    ],
  },
  {
    id: "pro_monthly",
    name: "Pro",
    subtitle: "For safety enthusiasts",
    price: 9.99,
    priceLabel: "/mo",
    icon: Crown,
    description: "Maximum protection with AI-powered insights",
    btnText: "Subscribe",
    btnVariant: "default" as const,
    yearlyId: "pro_yearly",
    yearlyPrice: 99.99,
    features: [
      { text: "Unlimited reports", included: true },
      { text: "20 watch zones", included: true },
      { text: "Priority alerts", included: true },
      { text: "Unlimited alert history", included: true },
      { text: "Community map access", included: true },
      { text: "365-day data retention", included: true },
      { text: "AI risk prediction", included: true },
      { text: "Report export (CSV/PDF)", included: true },
    ],
  },
];

export default function PricingPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [annual, setAnnual] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    setLoadingPlan(planId);

    if (!isAuthenticated) {
      router.push(`/register?redirect=/pricing&plan=${planId}`);
      return;
    }

    try {
      const formData = new FormData();
      formData.set("tier", annual ? annualTier(planId) : planId);
      await checkoutAction(formData);
    } catch (error) {
      console.error("Checkout error:", error);
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-background via-background to-muted/30">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <Badge
            variant="outline"
            className="mb-6 border-primary/20 bg-primary/5 px-4 py-1.5 text-sm text-primary"
          >
            <Shield className="mr-1.5 h-3.5 w-3.5" />
            Simple Pricing
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Protect what&apos;s yours.
            <br />
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Pick your plan.
            </span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Start free. Upgrade when you need more.
          </p>
        </div>

        {/* Annual / Monthly toggle */}
        <div className="mt-10 flex items-center justify-center gap-3">
          <span
            className={cn(
              "text-sm font-medium",
              !annual ? "text-foreground" : "text-muted-foreground",
            )}
          >
            Monthly
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={annual}
            onClick={() => setAnnual(!annual)}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors",
              annual
                ? "bg-primary"
                : "bg-input",
            )}
          >
            <span
              className={cn(
                "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform shadow-sm",
                annual && "translate-x-5",
              )}
            />
          </button>
          <span
            className={cn(
              "text-sm font-medium",
              annual ? "text-foreground" : "text-muted-foreground",
            )}
          >
            Annual
            <Badge
              variant="outline"
              className="ml-1.5 bg-green-500/10 text-green-600 border-green-500/20 text-[10px] px-1.5 py-0"
            >
              Save ~17%
            </Badge>
          </span>
        </div>

        {/* Pricing Cards */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            const isPopular = plan.popular;
            const displayPrice = annual && plan.yearlyPrice
              ? plan.yearlyPrice
              : plan.price;
            const displayLabel = annual
              ? "/yr"
              : plan.priceLabel;

            return (
              <Card
                key={plan.id}
                className={cn(
                  "relative flex flex-col p-6 transition-all hover:shadow-lg",
                  isPopular
                    ? "border-primary/50 shadow-primary/5 shadow-md"
                    : "border-border/40",
                )}
              >
                {/* Popular badge */}
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground text-xs px-3 py-1">
                      Most Popular
                    </Badge>
                  </div>
                )}

                {/* Header */}
                <div className="flex items-center gap-2">
                  <Icon
                    className={cn(
                      "h-6 w-6",
                      plan.id === "free"
                        ? "text-muted-foreground"
                        : plan.id === "premium_monthly"
                          ? "text-blue-500"
                          : "text-amber-500",
                    )}
                  />
                  <div>
                    <h2 className="text-lg font-bold">{plan.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {plan.subtitle}
                    </p>
                  </div>
                </div>

                {/* Price */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold">
                      £{displayPrice}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {displayLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {plan.description}
                  </p>
                </div>

                {/* CTA */}
                <Button
                  variant={plan.btnVariant}
                  size="lg"
                  className={cn(
                    "mt-6 w-full gap-1",
                    isPopular && "bg-primary hover:bg-primary/90",
                  )}
                  disabled={loadingPlan === plan.id}
                  onClick={() => handleSubscribe(plan.id)}
                >
                  {loadingPlan === plan.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : plan.id === "free" ? (
                    "Get Started"
                  ) : (
                    <>
                      {plan.btnText}
                      <ChevronRight className="h-4 w-4" />
                    </>
                  )}
                </Button>

                <Separator className="my-6" />

                {/* Features */}
                <ul className="flex-1 space-y-3">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      {feature.included ? (
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      ) : (
                        <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/40" />
                      )}
                      <span
                        className={
                          feature.included
                            ? "text-foreground"
                            : "text-muted-foreground/50"
                        }
                      >
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Annual upsell */}
                {annual && plan.yearlyPrice && (
                  <div className="mt-4 rounded-lg bg-green-500/5 border border-green-500/20 p-3 text-center">
                    <p className="text-xs text-green-600 dark:text-green-400">
                      2 months free with annual billing
                    </p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {/* FAQ teaser */}
        <div className="mt-16 text-center">
          <p className="text-sm text-muted-foreground">
            All plans include community map access, real-time alerts, and GDPR-compliant data protection.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Questions?{" "}
            <a href="mailto:support@guardiansnatch.com" className="text-primary underline underline-offset-4 hover:text-primary/80">
              Contact us
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Resolve monthly plan ID to annual equivalent.
 */
function annualTier(monthlyId: string): string {
  const map: Record<string, string> = {
    premium_monthly: "premium_yearly",
    pro_monthly: "pro_yearly",
  };
  return map[monthlyId] ?? monthlyId;
}
