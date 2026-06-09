-- ──────────────────────────────────────────────────────────────
-- GuardianSnatch — Stripe Subscription Migration
-- ──────────────────────────────────────────────────────────────
-- Run this AFTER 00002_alerts_system.sql
-- Adds: Pro subscription tier, subscription RPC functions
-- ──────────────────────────────────────────────────────────────

-- 1. Add Pro tier to the subscription_tier enum ──────────────
ALTER TYPE subscription_tier ADD VALUE IF NOT EXISTS 'pro_monthly';
ALTER TYPE subscription_tier ADD VALUE IF NOT EXISTS 'pro_yearly';

-- 2. Function: Create or update subscription from Stripe ────

CREATE OR REPLACE FUNCTION public.upsert_subscription(
    p_user_id UUID,
    p_tier subscription_tier,
    p_status subscription_status,
    p_stripe_subscription_id TEXT,
    p_stripe_customer_id TEXT,
    p_current_period_start TIMESTAMPTZ,
    p_current_period_end TIMESTAMPTZ
) RETURNS VOID AS $$
BEGIN
    INSERT INTO public.subscriptions (
        user_id, tier, status,
        stripe_subscription_id, stripe_customer_id,
        current_period_start, current_period_end
    ) VALUES (
        p_user_id, p_tier, p_status,
        p_stripe_subscription_id, p_stripe_customer_id,
        p_current_period_start, p_current_period_end
    )
    ON CONFLICT (user_id)
    DO UPDATE SET
        tier = p_tier,
        status = p_status,
        stripe_subscription_id = p_stripe_subscription_id,
        stripe_customer_id = p_stripe_customer_id,
        current_period_start = p_current_period_start,
        current_period_end = p_current_period_end,
        updated_at = NOW(),
        canceled_at = CASE
            WHEN p_status IN ('canceled', 'past_due') THEN NOW()
            ELSE subscriptions.canceled_at
        END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Function: Get subscription by Stripe customer ID ──────

CREATE OR REPLACE FUNCTION public.get_subscription_by_stripe_customer(
    p_stripe_customer_id TEXT
) RETURNS TABLE (
    id UUID,
    user_id UUID,
    tier subscription_tier,
    status subscription_status,
    stripe_subscription_id TEXT,
    stripe_customer_id TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT s.id, s.user_id, s.tier, s.status,
           s.stripe_subscription_id, s.stripe_customer_id
    FROM public.subscriptions s
    WHERE s.stripe_customer_id = p_stripe_customer_id
    LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 4. Index for Stripe lookups ─────────────────────────────

CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer
    ON public.subscriptions(stripe_customer_id)
    WHERE stripe_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription
    ON public.subscriptions(stripe_subscription_id)
    WHERE stripe_subscription_id IS NOT NULL;
