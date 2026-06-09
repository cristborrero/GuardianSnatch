"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createCheckoutSession,
  createPortalSession,
  getPriceId,
} from "@/lib/stripe";
import type { Database } from "@/types/supabase";

/**
 * Create a Stripe Checkout session and redirect the user to it.
 *
 * Called from Pricing page or UpgradeGate components.
 */
export async function checkoutAction(formData: FormData) {
  const tier = formData.get("tier") as string;

  if (!tier || tier === "free") {
    throw new Error("Free plan doesn't require checkout");
  }

  const priceId = getPriceId(tier);
  if (!priceId) {
    throw new Error(`No Stripe price configured for tier: ${tier}`);
  }

  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[],
        ) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("You must be logged in to subscribe");
  }

  // Fetch existing subscription for customer ID
  const { data: existingSub } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .single();

  const existing = existingSub as unknown as { stripe_customer_id: string | null } | null;

  const session = await createCheckoutSession({
    customerId: existing?.stripe_customer_id,
    priceId,
    userId: user.id,
    email: user.email ?? "",
    successUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard?checkout=success`,
    cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/pricing?checkout=canceled`,
  });

  if (!session.url) {
    throw new Error("Failed to create checkout session");
  }

  redirect(session.url);
}

/**
 * Redirect to Stripe Customer Portal for billing management.
 */
export async function portalAction() {
  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[],
        ) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Not authenticated");
  }

  const { data: sub } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .single();

  const subscription = sub as unknown as { stripe_customer_id: string | null } | null;

  if (!subscription?.stripe_customer_id) {
    throw new Error("No Stripe customer found");
  }

  const session = await createPortalSession({
    customerId: subscription.stripe_customer_id,
    returnUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/settings`,
  });

  if (!session.url) {
    throw new Error("Failed to create portal session");
  }

  redirect(session.url);
}
