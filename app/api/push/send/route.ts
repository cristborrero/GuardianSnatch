import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import webpush from "web-push";

/**
 * POST /api/push/send
 *
 * Sends a push notification to all subscriptions for a user.
 * Called from Supabase Database Webhook when an alert is inserted.
 * Can also be called manually for testing.
 *
 * Body:
 *   { user_id: string, title: string, message: string, severity?: string, alertId?: string }
 *
 * Requires env vars:
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
 */
export async function POST(request: Request) {
  try {
    const { user_id, title, message, severity, alertId } = await request.json();

    if (!user_id || !title || !message) {
      return NextResponse.json(
        { error: "Missing required fields: user_id, title, message" },
        { status: 400 },
      );
    }

    // Check VAPID keys
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT ?? "mailto:admin@guardiansnatch.com";

    if (!publicKey || !privateKey) {
      return NextResponse.json(
        { error: "VAPID keys not configured. Run: npx web-push generate-vapid-keys" },
        { status: 500 },
      );
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    // Use service role to bypass RLS
    const serviceClient = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll() {
            return [];
          },
          setAll() {
            // No cookies needed for service role
          },
        },
      },
    );

    const { data: subscriptions, error: fetchError } = await serviceClient
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", user_id);

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ sent: 0, message: "No subscriptions found" });
    }

    // Build push payload
    const payload = JSON.stringify({
      title,
      message,
      severity: severity ?? "medium",
      alertId: alertId ?? null,
      url: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/alerts`,
      tag: `guardiansnatch-alert-${alertId ?? Date.now()}`,
    });

    // Send to all subscriptions (with best-effort)
    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh_key,
                auth: sub.auth_key,
              },
            },
            payload,
          );
          return { endpoint: sub.endpoint, status: "sent" };
        } catch (pushError) {
          // If subscription is expired or invalid, remove it
          if (
            pushError instanceof Error &&
            (pushError.message.includes("410") ||
              pushError.message.includes("404") ||
              pushError.message.includes("expired"))
          ) {
            await serviceClient
              .from("push_subscriptions")
              .delete()
              .eq("endpoint", sub.endpoint);
            return { endpoint: sub.endpoint, status: "removed" };
          }
          return { endpoint: sub.endpoint, status: "failed", error: String(pushError) };
        }
      }),
    );

    const sent = results.filter(
      (r) => r.status === "fulfilled" && r.value.status === "sent",
    ).length;
    const removed = results.filter(
      (r) => r.status === "fulfilled" && r.value.status === "removed",
    ).length;

    return NextResponse.json({
      sent,
      removed,
      total: subscriptions.length,
    });
  } catch (error) {
    console.error("Push send error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
