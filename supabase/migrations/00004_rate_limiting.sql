-- ────────────────────────────────────────────────────────────
-- GuardianSnatch — Rate Limiting & Anti-Spam Migration
-- ────────────────────────────────────────────────────────────
-- Tracks rate limit violations to enable temporary blocks.
-- The actual rate checks query the `reports` table directly.
-- ────────────────────────────────────────────────────────────

-- 1. Rate Violations Log ────────────────────────────────────
-- Records each time a user hits a rate limit.
-- 3+ violations in 24h → automatic 24h block.
CREATE TABLE public.report_rate_violations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    violation_type  TEXT NOT NULL, -- 'too_many_per_hour', 'too_soon', 'duplicate_location'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for quick user lookups and block checks
CREATE INDEX idx_rate_violations_user_time
    ON public.report_rate_violations(user_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.report_rate_violations ENABLE ROW LEVEL SECURITY;

-- Only the user can see their own violations (transparency)
CREATE POLICY "Users can view their own violations"
    ON public.report_rate_violations
    FOR SELECT
    USING (auth.uid() = user_id);

-- Only the server (service role) or the user can insert (for audit)
CREATE POLICY "Users can insert their own violations"
    ON public.report_rate_violations
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- 2. RPC: Check if user is currently blocked ────────────────
-- Returns the blocked_until timestamp if blocked, null otherwise.
-- Blocked if: 3+ violations in the last 24h
CREATE OR REPLACE FUNCTION check_report_block(p_user_id UUID)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_violation_count INT;
    v_oldest_allowed TIMESTAMPTZ;
BEGIN
    -- Count violations in the last 24h
    SELECT COUNT(*) INTO v_violation_count
    FROM public.report_rate_violations
    WHERE user_id = p_user_id
      AND created_at > NOW() - INTERVAL '24 hours';

    -- If 3+ violations, block for 24h from the first violation
    IF v_violation_count >= 3 THEN
        SELECT MIN(created_at) + INTERVAL '24 hours'
        INTO v_oldest_allowed
        FROM public.report_rate_violations
        WHERE user_id = p_user_id
          AND created_at > NOW() - INTERVAL '24 hours';

        RETURN v_oldest_allowed;
    END IF;

    RETURN NULL;
END;
$$;

-- 3. RPC: Log a rate limit violation ────────────────────────
CREATE OR REPLACE FUNCTION log_rate_violation(
    p_user_id UUID,
    p_violation_type TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.report_rate_violations (user_id, violation_type)
    VALUES (p_user_id, p_violation_type);
END;
$$;

-- 4. Cleanup old violations (older than 7 days)
CREATE OR REPLACE FUNCTION clean_old_violations()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    DELETE FROM public.report_rate_violations
    WHERE created_at < NOW() - INTERVAL '7 days';
END;
$$;

-- Schedule cleanup daily (requires pg_cron extension in Supabase)
-- SELECT cron.schedule('clean-rate-violations', '0 3 * * *', 'SELECT clean_old_violations();');
