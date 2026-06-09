"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Settings,
  Bell,
  Map,
  Shield,
  Loader2,
  CheckCircle,
  XCircle,
  CreditCard,
  ExternalLink,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useSubscription } from "@/hooks/useSubscription";
import { PlanBadge } from "@/components/subscription/plan-badge";
import { portalAction } from "@/actions/stripe";

export default function SettingsPage() {
  const router = useRouter();
  const {
    state,
    error,
    isSubscribed,
    subscribe,
    unsubscribe,
  } = usePushNotifications();

  const { tier, isPaid, loading: subLoading } = useSubscription();
  const [portalLoading, setPortalLoading] = useState(false);

  const handlePortal = async () => {
    setPortalLoading(true);
    try {
      await portalAction();
    } catch {
      setPortalLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your account and notification preferences
          </p>
        </div>
      </div>

      {/* ── Subscription & Billing ────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-4 w-4" />
            Subscription & Billing
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current plan */}
          <div className="flex items-center justify-between">
            <div>
              <Label>Current Plan</Label>
              <p className="text-sm text-muted-foreground">
                {subLoading
                  ? "Loading..."
                  : isPaid
                    ? "You&apos;re on a paid plan"
                    : "You&apos;re on the Free plan"}
              </p>
            </div>
            <PlanBadge size="md" variant="badge" />
          </div>

          <Separator />

          {/* Upgrade / Manage */}
          <div className="flex items-center justify-between">
            <div>
              <Label>Manage Subscription</Label>
              <p className="text-sm text-muted-foreground">
                {isPaid
                  ? "Change plan, update payment, or cancel"
                  : "Upgrade for unlimited reports and premium features"}
              </p>
            </div>
            {isPaid ? (
              <Button
                variant="outline"
                size="sm"
                className="gap-1"
                disabled={portalLoading}
                onClick={handlePortal}
              >
                {portalLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <ExternalLink className="h-3 w-3" />
                )}
                Manage
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/pricing")}
              >
                View Plans
              </Button>
            )}
          </div>

          {/* Usage info */}
          {!isPaid && (
            <>
              <Separator />
              <div className="rounded-lg border border-primary/10 bg-primary/5 p-3">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Free plan limits:</strong>{" "}
                  3 reports/month, 1 watch zone, 48h alert history.
                  {" "}
                  <button
                    onClick={() => router.push("/pricing")}
                    className="text-primary underline underline-offset-2 hover:text-primary/80"
                  >
                    Upgrade to unlock more
                  </button>
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Notifications ─────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Push notifications</Label>
              <p className="text-sm text-muted-foreground">
                Get instant alerts when thefts occur near your watch zones
              </p>
            </div>
            <PushButton
              state={state}
              isSubscribed={isSubscribed}
              error={error}
              onSubscribe={subscribe}
              onUnsubscribe={unsubscribe}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Sound alerts</Label>
              <p className="text-sm text-muted-foreground">
                Play an alert sound when a new notification arrives
              </p>
            </div>
            <Badge variant="secondary" className="text-xs">
              Always On
            </Badge>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Email alerts</Label>
              <p className="text-sm text-muted-foreground">
                Daily summary of incidents in your area
              </p>
            </div>
            <Button variant="outline" size="sm" disabled>
              Coming Soon
            </Button>
          </div>

          {state === "unsupported" && (
            <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3">
              <p className="text-xs text-yellow-600 dark:text-yellow-400">
                Push notifications are not supported in your browser or environment.
              </p>
            </div>
          )}

          {state === "denied" && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <p className="text-xs text-destructive">
                Notifications are blocked. Allow notifications in your browser settings.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Map Preferences ───────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Map className="h-4 w-4" />
            Map Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Default map view</Label>
              <p className="text-sm text-muted-foreground">Centered on your location or all of London</p>
            </div>
            <Button variant="outline" size="sm">London</Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Show hotspots</Label>
              <p className="text-sm text-muted-foreground">Display AI-predicted risk zones on the map</p>
            </div>
            <Button variant="outline" size="sm" className="bg-primary/10 text-primary">On</Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Alert markers on map</Label>
              <p className="text-sm text-muted-foreground">Show active alert locations with pulsing markers</p>
            </div>
            <Button variant="outline" size="sm" className="bg-primary/10 text-primary">On</Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Account ───────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4" />
            Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Data & privacy</Label>
              <p className="text-sm text-muted-foreground">GDPR compliant — your data is anonymized</p>
            </div>
            <Button variant="ghost" size="sm" className="text-destructive">
              Export Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function PushButton({
  state,
  isSubscribed,
  error,
  onSubscribe,
  onUnsubscribe,
}: {
  state: string;
  isSubscribed: boolean;
  error: string | null;
  onSubscribe: () => void;
  onUnsubscribe: () => void;
}) {
  if (state === "subscribing") {
    return (
      <Button variant="outline" size="sm" disabled>
        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
        Enabling...
      </Button>
    );
  }

  if (state === "unsupported") {
    return (
      <Badge variant="outline" className="text-xs text-muted-foreground">
        N/A
      </Badge>
    );
  }

  if (state === "denied") {
    return (
      <Badge variant="outline" className="text-xs text-destructive border-destructive/30">
        <XCircle className="mr-1 h-3 w-3" />
        Blocked
      </Badge>
    );
  }

  if (isSubscribed) {
    return (
      <div className="flex items-center gap-2">
        <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">
          <CheckCircle className="mr-1 h-3 w-3" />
          Enabled
        </Badge>
        <Button variant="outline" size="sm" onClick={onUnsubscribe}>
          Disable
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <Button variant="outline" size="sm" onClick={onSubscribe}>
        Retry
      </Button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={onSubscribe}>
      Enable
    </Button>
  );
}
