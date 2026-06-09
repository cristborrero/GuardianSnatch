"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";

type PushState =
  | "unsupported"
  | "denied"
  | "granted"
  | "subscribing"
  | "subscribed"
  | "error";

type PushSubscriptionInfo = {
  endpoint: string;
  p256dh_key: string;
  auth_key: string;
};

/**
 * Hook to manage Web Push notification subscriptions.
 *
 * Flow:
 * 1. Check support + permission
 * 2. Register service worker
 * 3. Subscribe with VAPID public key
 * 4. Save subscription to Supabase
 *
 * Usage in Settings:
 *   const { state, subscribe, unsubscribe } = usePushNotifications();
 */
export function usePushNotifications() {
  const [state, setState] = useState<PushState>("unsupported");
  const [error, setError] = useState<string | null>(null);
  const [subscription, setSubscription] =
    useState<PushSubscriptionInfo | null>(null);
  const swRef = useRef<ServiceWorkerRegistration | null>(null);

  const checkExistingSubscription = useCallback(async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      swRef.current = registration;

      const existingSub = await registration.pushManager.getSubscription();
      if (existingSub) {
        setSubscription(serializeSubscription(existingSub));
        setState("subscribed");
      } else {
        setState("granted");
      }
    } catch {
      setState("error");
      setError("Failed to check push subscription");
    }
  }, []);

  // Check current state on mount
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported");
      return;
    }

    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }

    if (Notification.permission === "granted") {
      checkExistingSubscription();
    } else {
      setState("granted");
    }
  }, [checkExistingSubscription]);

  const subscribe = useCallback(async () => {
    if (state === "subscribed") return;

    try {
      setState("subscribing");
      setError(null);

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        setError("Notification permission denied");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      swRef.current = registration;

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        throw new Error("VAPID public key not configured");
      }

      const pushSub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as any,
      });

      const subInfo = serializeSubscription(pushSub);

      // Save to backend
      const supabase = createSupabaseClient();
      const { error: saveError } = await supabase
        .from("push_subscriptions")
        .insert({
          endpoint: subInfo.endpoint,
          p256dh_key: subInfo.p256dh_key,
          auth_key: subInfo.auth_key,
          user_agent: navigator.userAgent,
        } as never);

      if (saveError) throw saveError;

      setSubscription(subInfo);
      setState("subscribed");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Failed to subscribe");
    }
  }, [state]);

  const unsubscribe = useCallback(async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const pushSub = await registration.pushManager.getSubscription();

      if (pushSub) {
        await pushSub.unsubscribe();

        const supabase = createSupabaseClient();
        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", pushSub.endpoint) as never;
      }

      setSubscription(null);
      setState("granted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unsubscribe");
    }
  }, []);

  return {
    state,
    error,
    isSupported: state !== "unsupported",
    isSubscribed: state === "subscribed",
    subscription,
    subscribe,
    unsubscribe,
  };
}

// ── Helpers ───────────────────────────────────────────────

function serializeSubscription(sub: PushSubscription): PushSubscriptionInfo {
  const key = sub.toJSON().keys as {
    p256dh: string;
    auth: string;
  } | null;
  return {
    endpoint: sub.endpoint,
    p256dh_key: key?.p256dh ?? "",
    auth_key: key?.auth ?? "",
  };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from({ length: rawData.length }, (_, i) =>
    rawData.charCodeAt(i),
  );
}
