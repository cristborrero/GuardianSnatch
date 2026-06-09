-- ────────────────────────────────────────────────────────────
-- GuardianSnatch — Seed Data for Development
-- ────────────────────────────────────────────────────────────
-- Run this after applying the migration to get sample data.
-- Usage: psql -d your_db -f supabase/seed.sql
-- ────────────────────────────────────────────────────────────

-- Insert risk scores for central London hotspots
INSERT INTO public.risk_scores (location, risk_score, level, time_slot, day_of_week)
VALUES
    -- Oxford Circus / Regent Street (high snatch zone)
    (ST_GeogFromText('SRID=4326;POINT(-0.1419 51.5154)'), 0.85, 'high', '17:00-19:00', 5),
    (ST_GeogFromText('SRID=4326;POINT(-0.1419 51.5154)'), 0.72, 'high', '18:00-20:00', 6),
    (ST_GeogFromText('SRID=4326;POINT(-0.1419 51.5154)'), 0.55, 'moderate', '12:00-14:00', 3),

    -- Camden Town
    (ST_GeogFromText('SRID=4326;POINT(-0.1435 51.5396)'), 0.78, 'high', '22:00-00:00', 6),
    (ST_GeogFromText('SRID=4326;POINT(-0.1435 51.5396)'), 0.62, 'moderate', '20:00-22:00', 5),

    -- Shoreditch
    (ST_GeogFromText('SRID=4326;POINT(-0.0786 51.5246)'), 0.81, 'high', '23:00-01:00', 6),
    (ST_GeogFromText('SRID=4326;POINT(-0.0786 51.5246)'), 0.65, 'moderate', '18:00-20:00', 5),

    -- Liverpool Street / Bank
    (ST_GeogFromText('SRID=4326;POINT(-0.0825 51.5174)'), 0.45, 'moderate', '08:00-09:00', 2),
    (ST_GeogFromText('SRID=4326;POINT(-0.0825 51.5174)'), 0.60, 'moderate', '17:00-19:00', 4),

    -- Westfield Stratford
    (ST_GeogFromText('SRID=4326;POINT(-0.0085 51.5445)'), 0.70, 'high', '15:00-17:00', 6),

    -- Brixton
    (ST_GeogFromText('SRID=4326;POINT(-0.1155 51.4615)'), 0.73, 'high', '19:00-21:00', 5),

    -- King's Cross
    (ST_GeogFromText('SRID=4326;POINT(-0.1234 51.5309)'), 0.58, 'moderate', '07:00-09:00', 1),
    (ST_GeogFromText('SRID=4326;POINT(-0.1234 51.5309)'), 0.66, 'moderate', '17:00-19:00', 4);

-- Insert sample hotspots (active)
INSERT INTO public.hotspots (location, radius_meters, level, report_count, last_incident_at, predicted_risk_score, expires_at)
VALUES
    (ST_GeogFromText('SRID=4326;POINT(-0.1419 51.5154)'), 300, 'severe', 12, NOW() - INTERVAL '2 hours', 0.88, NOW() + INTERVAL '24 hours'),
    (ST_GeogFromText('SRID=4326;POINT(-0.1435 51.5396)'), 250, 'high', 7, NOW() - INTERVAL '6 hours', 0.72, NOW() + INTERVAL '24 hours'),
    (ST_GeogFromText('SRID=4326;POINT(-0.0786 51.5246)'), 200, 'high', 5, NOW() - INTERVAL '12 hours', 0.65, NOW() + INTERVAL '24 hours');

-- Note: Reports need a real user_id to be inserted.
-- Use the Supabase dashboard or app to create test reports after signing up.
