import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";

/**
 * POST /api/stripe/webhook
 *
 * Handles Stripe webhook events.
 * Uses the STRIPE_WEBHOOK_SECRET to verify event signatures.
 *
 * Events handled:
 *   - checkout.session.completed → create/update subscription
 *   - customer.subscription.updated → update tier/status/period
 *   - customer.subscription.deleted → set to free/canceled
 *   - invoice.paid → update current_period_end
 *   - invoice.payment_failed → set to past_due
 */
export async function POST(request: Request) {
  try {
    const sig = request.headers.get("stripe-signature");
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !webhookSecret) {
      return NextResponse.json(
        { error: "Missing stripe-signature header or webhook secret" },
        { status: 400 },
      );
    }

    const body = await request.text();
    const stripe = getStripe();

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 },
      );
    }

    // Use service role client to bypass RLS
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll: () => [],
          setAll: () => {},
        },
      },
    );

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        // Fetch the subscription details from Stripe
        const subscription = (await stripe.subscriptions.retrieve(
          session.subscription as string,
        )) as unknown as Stripe.Subscription;

        const tier = mapStripeToTier(
          subscription.items.data[0]?.price.id ?? "",
        );

        const subAny = subscription as unknown as {
          status: string;
          current_period_start: number;
          current_period_end: number;
          items: { data: Array<{ price: { id: string } }> };
        };

        await supabase.rpc("upsert_subscription", {
          p_user_id: session.metadata?.user_id ?? "",
          p_tier: tier,
          p_status: mapStripeStatus(subAny.status),
          p_stripe_subscription_id: session.subscription as string,
          p_stripe_customer_id: session.customer as string,
          p_current_period_start: new Date(
            subAny.current_period_start * 1000,
          ).toISOString(),
          p_current_period_end: new Date(
            subAny.current_period_end * 1000,
          ).toISOString(),
        });

        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const subscription = event.data.object as unknown as {
          id: string;
          customer: string;
          status: string;
          current_period_start: number;
          current_period_end: number;
          items: { data: Array<{ price: { id: string } }> };
          metadata: Record<string, string>;
        };

        const tier = mapStripeToTier(
          subscription.items.data[0]?.price.id ?? "",
        );

        // Find the user by subscription metadata or customer
        let userId = subscription.metadata?.user_id;
        if (!userId) {
          const { data: sub } = await supabase
            .rpc("get_subscription_by_stripe_customer", {
              p_stripe_customer_id: subscription.customer as string,
            });

          if (sub && (sub as Array<{ user_id: string }>).length > 0) {
            userId = (sub as Array<{ user_id: string }>)[0].user_id;
          }
        }

        if (userId) {
          await supabase.rpc("upsert_subscription", {
            p_user_id: userId,
            p_tier: tier,
            p_status: mapStripeStatus(subscription.status),
            p_stripe_subscription_id: subscription.id,
            p_stripe_customer_id: subscription.customer as string,
            p_current_period_start: new Date(
              subscription.current_period_start * 1000,
            ).toISOString(),
            p_current_period_end: new Date(
              subscription.current_period_end * 1000,
            ).toISOString(),
          });
        }

        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as unknown as {
          id: string;
          customer: string;
          metadata: Record<string, string>;
        };

        let userId = subscription.metadata?.user_id;
        if (!userId) {
          const { data: sub } = await supabase
            .rpc("get_subscription_by_stripe_customer", {
              p_stripe_customer_id: subscription.customer,
            });
          if (sub && (sub as Array<{ user_id: string }>).length > 0) {
            userId = (sub as Array<{ user_id: string }>)[0].user_id;
          }
        }

        if (userId) {
          await supabase
            .from("subscriptions")
            .update({
              tier: "free",
              status: "canceled",
              stripe_subscription_id: null,
              updated_at: new Date().toISOString(),
            } as never)
            .eq("user_id", userId);
        }

        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as unknown as {
          subscription: string | null;
          customer: string;
        };

        if (invoice.subscription) {
          await supabase
            .from("subscriptions")
            .update({ status: "past_due" })
            .eq("stripe_subscription_id", invoice.subscription);
        }

        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 },
    );
  }
}

// ── Helpers ─────────────────────────────────────────────────

function mapStripeToTier(priceId: string): string {
  const priceMap: Record<string, string> = {
    [process.env.STRIPE_PRICE_PREMIUM_MONTHLY ?? ""]: "premium_monthly",
    [process.env.STRIPE_PRICE_PREMIUM_YEARLY ?? ""]: "premium_yearly",
    [process.env.STRIPE_PRICE_PRO_MONTHLY ?? ""]: "pro_monthly",
    [process.env.STRIPE_PRICE_PRO_YEARLY ?? ""]: "pro_yearly",
  };
  return priceMap[priceId] ?? "free";
}

function mapStripeStatus(
  status: string,
): "active" | "canceled" | "past_due" | "trialing" {
  switch (status) {
    case "active":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    case "trialing":
      return "trialing";
    default:
      return "active";
  }
}
