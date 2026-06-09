import Stripe from "stripe";

/**
 * Stripe server-side instance.
 * Initialized lazily with the secret key from env.
 */
let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    _stripe = new Stripe(key, {
      apiVersion: Stripe.API_VERSION,
      typescript: true,
    });
  }
  return _stripe;
}

// ── Price Constants ─────────────────────────────────────────
// These are the Stripe Price IDs you create in the Stripe Dashboard.
// They map to: Free, Premium (£4.99/mo), Pro (£9.99/mo)
//
// SETUP: Go to Stripe Dashboard → Products → Create three products:
//   Premium Monthly  → £4.99  → set these env vars
//   Premium Yearly   → £49.99 → set these env vars
//   Pro Monthly      → £9.99  → set these env vars
//   Pro Yearly       → £99.99 → set these env vars

export const STRIPE_PRICES = {
  premium_monthly: process.env.STRIPE_PRICE_PREMIUM_MONTHLY ?? "",
  premium_yearly: process.env.STRIPE_PRICE_PREMIUM_YEARLY ?? "",
  pro_monthly: process.env.STRIPE_PRICE_PRO_MONTHLY ?? "",
  pro_yearly: process.env.STRIPE_PRICE_PRO_YEARLY ?? "",
} as const;

export type PriceLookupKey = keyof typeof STRIPE_PRICES;

/**
 * Resolve a subscription tier to a Stripe Price ID.
 */
export function getPriceId(tier: string): string | null {
  const key = tier as PriceLookupKey;
  return STRIPE_PRICES[key] ?? null;
}

/**
 * Resolve a Stripe Price ID back to a subscription tier.
 */
export function getTierFromPriceId(priceId: string): string {
  const entry = Object.entries(STRIPE_PRICES).find(
    ([, id]) => id === priceId,
  );
  return entry?.[0] ?? "free";
}

// ── Plan Metadata ───────────────────────────────────────────

export type PlanConfig = {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: "month" | "year";
  stripePriceId: string;
  popular?: boolean;
};

export const PLANS: PlanConfig[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    currency: "GBP",
    interval: "month",
    stripePriceId: "",
  },
  {
    id: "premium_monthly",
    name: "Premium",
    price: 4.99,
    currency: "GBP",
    interval: "month",
    stripePriceId: STRIPE_PRICES.premium_monthly,
    popular: true,
  },
  {
    id: "premium_yearly",
    name: "Premium",
    price: 49.99,
    currency: "GBP",
    interval: "year",
    stripePriceId: STRIPE_PRICES.premium_yearly,
  },
  {
    id: "pro_monthly",
    name: "Pro",
    price: 9.99,
    currency: "GBP",
    interval: "month",
    stripePriceId: STRIPE_PRICES.pro_monthly,
  },
  {
    id: "pro_yearly",
    name: "Pro",
    price: 99.99,
    currency: "GBP",
    interval: "year",
    stripePriceId: STRIPE_PRICES.pro_yearly,
  },
];

// ── Exported Helpers ────────────────────────────────────────

/**
 * Create a Stripe Checkout Session.
 */
export async function createCheckoutSession(params: {
  customerId?: string | null;
  priceId: string;
  userId: string;
  email: string;
  successUrl: string;
  cancelUrl: string;
}) {
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: params.customerId ?? undefined,
    customer_email: params.customerId ? undefined : params.email,
    line_items: [{ price: params.priceId, quantity: 1 }],
    subscription_data: {
      metadata: {
        user_id: params.userId,
      },
    },
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });

  return session;
}

/**
 * Create a Stripe Customer Portal session.
 */
export async function createPortalSession(params: {
  customerId: string;
  returnUrl: string;
}) {
  const stripe = getStripe();

  const session = await stripe.billingPortal.sessions.create({
    customer: params.customerId,
    return_url: params.returnUrl,
  });

  return session;
}

/**
 * Retrieve a subscription by Stripe subscription ID.
 */
export async function getStripeSubscription(subscriptionId: string) {
  const stripe = getStripe();
  return stripe.subscriptions.retrieve(subscriptionId);
}

export { getStripe };
