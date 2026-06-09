-- ──────────────────────────────────────────────────────────────
-- GuardianSnatch — Alert System Migration
-- ──────────────────────────────────────────────────────────────
-- Run this AFTER 00001_initial_schema.sql
-- Adds: alert generation trigger, push_subscriptions table, helper functions
-- ──────────────────────────────────────────────────────────────

-- 1. Push Subscriptions Table (Web Push) ────────────────────

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    endpoint        TEXT NOT NULL UNIQUE,
    p256dh_key      TEXT NOT NULL,
    auth_key        TEXT NOT NULL,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policy: SELECT, UPDATE, DELETE use USING (existing row)
-- INSERT uses WITH CHECK: new row's user_id MUST equal auth.uid()
-- The trigger will set user_id automatically if not provided
CREATE POLICY "Users can manage own push subscriptions"
    ON public.push_subscriptions FOR ALL
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Instead of relying on client-provided user_id, use a trigger
-- to set it from the authenticated user context
CREATE OR REPLACE FUNCTION public.set_push_subscription_user_id()
RETURNS TRIGGER AS $$
BEGIN
    NEW.user_id := auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER set_push_subscription_user_id
    BEFORE INSERT ON public.push_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.set_push_subscription_user_id();

CREATE INDEX idx_push_subs_user_id ON public.push_subscriptions(user_id);

-- 2. Alert Generation Function ──────────────────────────────

CREATE OR REPLACE FUNCTION public.generate_alert_for_nearby_users()
RETURNS TRIGGER AS $$
DECLARE
    nearby_zone RECORD;
    alert_title TEXT;
    alert_message TEXT;
    alert_severity alert_severity;
BEGIN
    -- Determine severity based on report category
    alert_severity := CASE NEW.category
        WHEN 'phone_snatch' THEN 'high'
        WHEN 'bike_theft' THEN 'high'
        WHEN 'ebike_theft' THEN 'high'
        WHEN 'attempted' THEN 'medium'
        WHEN 'suspicious' THEN 'low'
        ELSE 'medium'
    END;

    -- Build alert title based on category
    alert_title := CASE NEW.category
        WHEN 'phone_snatch' THEN '📱 Phone Snatch Reported Nearby'
        WHEN 'bike_theft' THEN '🚲 Bike Theft Reported Nearby'
        WHEN 'ebike_theft' THEN '⚡ E-Bike Theft Reported Nearby'
        WHEN 'attempted' THEN '⚠️ Attempted Theft Nearby'
        WHEN 'suspicious' THEN '👁️ Suspicious Activity Nearby'
        ELSE 'Incident Reported Nearby'
    END;

    -- Find all active watch zones within 1km of the report
    FOR nearby_zone IN
        SELECT wz.id, wz.user_id, wz.name, wz.radius_meters
        FROM public.watch_zones wz
        WHERE wz.active = TRUE
          AND ST_DWithin(
              wz.location,
              NEW.location,
              GREATEST(wz.radius_meters, 300)  -- At least 300m radius
          )
    LOOP
        -- Build contextual message
        alert_message := format(
            'A %s was reported near your watch zone "%s" at %s. %s',
            REPLACE(NEW.category::text, '_', ' '),
            nearby_zone.name,
            TO_CHAR(NEW.occurred_at, 'HH24:MI'),
            LEFT(NEW.description, 100)
        );

        -- Insert alert for this user
        INSERT INTO public.alerts (
            user_id,
            type,
            severity,
            title,
            message,
            location,
            radius_meters,
            related_report_id,
            read
        ) VALUES (
            nearby_zone.user_id,
            'new_report',
            alert_severity,
            alert_title,
            alert_message,
            NEW.obfuscated_location,
            nearby_zone.radius_meters,
            NEW.id,
            FALSE
        );
    END LOOP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Trigger ────────────────────────────────────────────────

DROP TRIGGER IF EXISTS on_report_created_generate_alerts ON public.reports;

CREATE TRIGGER on_report_created_generate_alerts
    AFTER INSERT ON public.reports
    FOR EACH ROW
    EXECUTE FUNCTION public.generate_alert_for_nearby_users();

-- 4. Function: Get unread alert count ──────────────────────

CREATE OR REPLACE FUNCTION public.get_unread_alert_count(user_uuid UUID)
RETURNS INT AS $$
    SELECT COUNT(*)::INT
    FROM public.alerts
    WHERE user_id = user_uuid
      AND read = FALSE;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 5. Function: Mark alert as read ──────────────────────────

CREATE OR REPLACE FUNCTION public.mark_alert_read(alert_uuid UUID)
RETURNS VOID AS $$
    UPDATE public.alerts
    SET read = TRUE
    WHERE id = alert_uuid
      AND user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- 6. Function: Mark all alerts as read for user ────────────

CREATE OR REPLACE FUNCTION public.mark_all_alerts_read()
RETURNS INT AS $$
DECLARE
    updated_count INT;
BEGIN
    UPDATE public.alerts
    SET read = TRUE
    WHERE user_id = auth.uid()
      AND read = FALSE;

    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RETURN updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Function: Get nearby active alerts for a location ─────

CREATE OR REPLACE FUNCTION public.get_nearby_alerts(
    user_lat FLOAT,
    user_lng FLOAT,
    radius_meters INT DEFAULT 500
)
RETURNS TABLE (
    id UUID,
    severity alert_severity,
    title TEXT,
    message TEXT,
    latitude FLOAT,
    longitude FLOAT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        a.id,
        a.severity,
        a.title,
        a.message,
        ST_Y(a.location::geometry) AS latitude,
        ST_X(a.location::geometry) AS longitude,
        a.created_at
    FROM public.alerts a
    WHERE a.user_id = auth.uid()
      AND a.read = FALSE
      AND ST_DWithin(
          a.location,
          ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
          radius_meters
      )
    ORDER BY a.created_at DESC
    LIMIT 20;
END;
$$ LANGUAGE plpgsql STABLE;
