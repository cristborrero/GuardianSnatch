-- ────────────────────────────────────────────────────────────
-- GuardianSnatch — Initial Schema Migration
-- ────────────────────────────────────────────────────────────
-- Run this in your Supabase SQL Editor or via:
--   npx supabase migration up
--
-- Dependencies: requires POSTGIS extension (enabled by default on Supabase)
-- ────────────────────────────────────────────────────────────

-- 0. Extensions ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Custom Types (Enums) ───────────────────────────────────

CREATE TYPE user_role AS ENUM ('free', 'premium', 'admin', 'moderator');
CREATE TYPE report_category AS ENUM ('phone_snatch', 'bike_theft', 'ebike_theft', 'attempted', 'suspicious');
CREATE TYPE report_status AS ENUM ('active', 'resolved', 'verified', 'flagged');
CREATE TYPE alert_type AS ENUM ('new_report', 'hotspot', 'zone_risk_change', 'preventive');
CREATE TYPE alert_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE hotspot_level AS ENUM ('low', 'moderate', 'high', 'severe');
CREATE TYPE subscription_tier AS ENUM ('free', 'premium_monthly', 'premium_yearly');
CREATE TYPE subscription_status AS ENUM ('active', 'canceled', 'past_due', 'trialing');

-- 2. Tables ─────────────────────────────────────────────────

-- 2.1 Profiles (extends Supabase auth.users)
CREATE TABLE public.profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name       TEXT,
    avatar_url      TEXT,
    phone           TEXT,
    role            user_role NOT NULL DEFAULT 'free',
    onboarded       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.2 Theft Reports
CREATE TABLE public.reports (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category            report_category NOT NULL,
    description         TEXT NOT NULL,
    location            GEOGRAPHY(Point, 4326) NOT NULL,
    obfuscated_location GEOGRAPHY(Point, 4326) NOT NULL,
    occurred_at         TIMESTAMPTZ NOT NULL,
    reported_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status              report_status NOT NULL DEFAULT 'active',
    device_type         TEXT,
    police_report_id    TEXT,
    image_urls          TEXT[] DEFAULT '{}',
    upvotes             INT NOT NULL DEFAULT 0 CHECK (upvotes >= 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.3 Alerts
CREATE TABLE public.alerts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type            alert_type NOT NULL,
    severity        alert_severity NOT NULL DEFAULT 'medium',
    title           TEXT NOT NULL,
    message         TEXT NOT NULL,
    location        GEOGRAPHY(Point, 4326) NOT NULL,
    radius_meters   INT NOT NULL DEFAULT 500,
    related_report_id UUID REFERENCES public.reports(id) ON DELETE SET NULL,
    read            BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.4 Hotspots (AI-predicted + crowd-sourced)
CREATE TABLE public.hotspots (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location            GEOGRAPHY(Point, 4326) NOT NULL,
    radius_meters       INT NOT NULL DEFAULT 300,
    level               hotspot_level NOT NULL DEFAULT 'moderate',
    report_count        INT NOT NULL DEFAULT 1 CHECK (report_count >= 0),
    last_incident_at    TIMESTAMPTZ NOT NULL,
    predicted_risk_score FLOAT NOT NULL DEFAULT 0.5 CHECK (predicted_risk_score >= 0 AND predicted_risk_score <= 1),
    expires_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.5 Subscriptions (Stripe integration)
CREATE TABLE public.subscriptions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    tier                    subscription_tier NOT NULL DEFAULT 'free',
    status                  subscription_status NOT NULL DEFAULT 'trialing',
    stripe_subscription_id  TEXT UNIQUE,
    stripe_customer_id      TEXT,
    current_period_start    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    current_period_end      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
    canceled_at             TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.6 Watch Zones (user-defined safe/vigilant zones)
CREATE TABLE public.watch_zones (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    location        GEOGRAPHY(Point, 4326) NOT NULL,
    radius_meters   INT NOT NULL DEFAULT 500 CHECK (radius_meters >= 100 AND radius_meters <= 5000),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.7 Risk Scores (per grid cell, pre-calculated)
CREATE TABLE public.risk_scores (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location        GEOGRAPHY(Point, 4326) NOT NULL,
    risk_score      FLOAT NOT NULL CHECK (risk_score >= 0 AND risk_score <= 1),
    level           hotspot_level NOT NULL,
    time_slot       TEXT NOT NULL,  -- e.g. "18:00-20:00"
    day_of_week     INT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    calculated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Indexes ────────────────────────────────────────────────

-- 3.1 Spatial indexes (PostGIS GIST)
CREATE INDEX idx_reports_location ON public.reports USING GIST (location);
CREATE INDEX idx_reports_obfuscated_location ON public.reports USING GIST (obfuscated_location);
CREATE INDEX idx_alerts_location ON public.alerts USING GIST (location);
CREATE INDEX idx_hotspots_location ON public.hotspots USING GIST (location);
CREATE INDEX idx_watch_zones_location ON public.watch_zones USING GIST (location);
CREATE INDEX idx_risk_scores_location ON public.risk_scores USING GIST (location);

-- 3.2 Performance indexes
CREATE INDEX idx_reports_user_id ON public.reports(user_id);
CREATE INDEX idx_reports_category ON public.reports(category);
CREATE INDEX idx_reports_status ON public.reports(status);
CREATE INDEX idx_reports_reported_at ON public.reports(reported_at DESC);
CREATE INDEX idx_reports_occurred_at ON public.reports(occurred_at DESC);

CREATE INDEX idx_alerts_user_id ON public.alerts(user_id);
CREATE INDEX idx_alerts_read ON public.alerts(read);
CREATE INDEX idx_alerts_created_at ON public.alerts(created_at DESC);

CREATE INDEX idx_hotspots_level ON public.hotspots(level);
CREATE INDEX idx_hotspots_expires_at ON public.hotspots(expires_at);
CREATE INDEX idx_hotspots_last_incident_at ON public.hotspots(last_incident_at DESC);

CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON public.subscriptions(status);

CREATE INDEX idx_watch_zones_user_id ON public.watch_zones(user_id);
CREATE INDEX idx_watch_zones_active ON public.watch_zones(active);

CREATE INDEX idx_risk_scores_time_slot ON public.risk_scores(time_slot);
CREATE INDEX idx_risk_scores_day_of_week ON public.risk_scores(day_of_week);

-- 3.3 Full-text search index for report descriptions
CREATE INDEX idx_reports_description_fts ON public.reports
    USING GIN (to_tsvector('english', description));

-- 4. Functions ──────────────────────────────────────────────

-- 4.1 Auto-update updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4.2 Create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NULL)
    );

    INSERT INTO public.subscriptions (user_id, tier, status)
    VALUES (NEW.id, 'free', 'active');

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4.3 Create hotspot when reports cluster
CREATE OR REPLACE FUNCTION public.update_hotspot_from_report()
RETURNS TRIGGER AS $$
DECLARE
    nearby_reports INT;
    avg_risk FLOAT;
BEGIN
    -- Count reports within 300m in the last 7 days
    SELECT COUNT(*)
    INTO nearby_reports
    FROM public.reports
    WHERE ST_DWithin(
        location,
        NEW.location,
        300
    )
    AND reported_at >= NOW() - INTERVAL '7 days'
    AND status != 'flagged';

    -- Update or insert hotspot
    IF nearby_reports >= 3 THEN
        INSERT INTO public.hotspots (
            location,
            radius_meters,
            level,
            report_count,
            last_incident_at,
            predicted_risk_score,
            expires_at
        ) VALUES (
            NEW.obfuscated_location,
            300,
            CASE
                WHEN nearby_reports >= 10 THEN 'severe'
                WHEN nearby_reports >= 7 THEN 'high'
                WHEN nearby_reports >= 5 THEN 'moderate'
                ELSE 'low'
            END,
            nearby_reports,
            NEW.occurred_at,
            LEAST(1.0, nearby_reports * 0.15),
            NOW() + INTERVAL '24 hours'
        )
        ON CONFLICT DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Triggers ───────────────────────────────────────────────

-- 5.1 Updated_at triggers
CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_reports_updated_at
    BEFORE UPDATE ON public.reports
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_hotspots_updated_at
    BEFORE UPDATE ON public.hotspots
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_watch_zones_updated_at
    BEFORE UPDATE ON public.watch_zones
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_risk_scores_updated_at
    BEFORE UPDATE ON public.risk_scores
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5.2 Auth trigger: auto-create profile + free subscription
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5.3 Hotspot trigger: update when report is created
CREATE TRIGGER on_report_created_update_hotspot
    AFTER INSERT ON public.reports
    FOR EACH ROW EXECUTE FUNCTION public.update_hotspot_from_report();

-- 6. Row Level Security ─────────────────────────────────────

-- 6.1 Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_scores ENABLE ROW LEVEL SECURITY;

-- 6.2 Profiles
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
    ON public.profiles FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- 6.3 Reports
CREATE POLICY "Anyone can view active reports (obfuscated)"
    ON public.reports FOR SELECT
    USING (status = 'active' OR status = 'verified');

CREATE POLICY "Users can view own reports (full data)"
    ON public.reports FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Authenticated users can create reports"
    ON public.reports FOR INSERT
    WITH CHECK (auth.role() = 'authenticated' AND user_id = auth.uid());

CREATE POLICY "Users can update own reports"
    ON public.reports FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Moderators can update any report"
    ON public.reports FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND (role = 'moderator' OR role = 'admin')
        )
    );

-- 6.4 Alerts
CREATE POLICY "Users can view own alerts"
    ON public.alerts FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can update own alerts (mark read)"
    ON public.alerts FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "System can create alerts"
    ON public.alerts FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

-- 6.5 Hotspots
CREATE POLICY "Anyone can view hotspots"
    ON public.hotspots FOR SELECT
    USING (TRUE);

-- 6.6 Subscriptions
CREATE POLICY "Users can view own subscription"
    ON public.subscriptions FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Service role can manage all subscriptions"
    ON public.subscriptions FOR ALL
    USING (auth.role() = 'service_role');

-- 6.7 Watch Zones
CREATE POLICY "Users can manage own watch zones"
    ON public.watch_zones FOR ALL
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- 6.8 Risk Scores
CREATE POLICY "Anyone can view risk scores"
    ON public.risk_scores FOR SELECT
    USING (TRUE);

-- 7. Seed data (optional) ───────────────────────────────────
-- Uncomment to insert sample data for testing:
--
-- INSERT INTO public.risk_scores (location, risk_score, level, time_slot, day_of_week)
-- VALUES
--     (ST_GeogFromText('SRID=4326;POINT(-0.1276 51.5074)'), 0.85, 'high', '18:00-20:00', 5),
--     (ST_GeogFromText('SRID=4326;POINT(-0.1276 51.5074)'), 0.45, 'moderate', '12:00-14:00', 3),
--     (ST_GeogFromText('SRID=4326;POINT(-0.1223 51.5115)'), 0.72, 'high', '22:00-00:00', 6);
