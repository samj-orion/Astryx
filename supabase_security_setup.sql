-- =========================================================
-- ASTRYX BACKEND SECURITY PROTOCOL (v1.2)
-- Row Level Security (RLS) & Structural Integrity
-- =========================================================

-- 1. Enable RLS on all Tactical Tables
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_settings ENABLE ROW LEVEL SECURITY;

-- 2. Identity (IP) Blocking Infrastructure
CREATE TABLE IF NOT EXISTS public.blocked_identities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identity_hash TEXT UNIQUE NOT NULL, -- Fingerprint or IP
    reason TEXT,
    blocked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.blocked_identities ENABLE ROW LEVEL SECURITY;

-- 3. Define Admin Access Policies (Full Override)
DO $$ 
BEGIN
    -- Applications
    DROP POLICY IF EXISTS "Admin Full Access - applications" ON public.applications;
    CREATE POLICY "Admin Full Access - applications" ON public.applications
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- Members
    DROP POLICY IF EXISTS "Admin Full Access - members" ON public.club_members;
    CREATE POLICY "Admin Full Access - members" ON public.club_members
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- Registrations
    DROP POLICY IF EXISTS "Admin Full Access - registrations" ON public.hackathon_registrations;
    CREATE POLICY "Admin Full Access - registrations" ON public.hackathon_registrations
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- Events & Settings
    DROP POLICY IF EXISTS "Admin Full Access - events" ON public.hackathon_events;
    CREATE POLICY "Admin Full Access - events" ON public.hackathon_events
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    DROP POLICY IF EXISTS "Admin Full Access - settings" ON public.hackathon_settings;
    CREATE POLICY "Admin Full Access - settings" ON public.hackathon_settings
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- Posts
    DROP POLICY IF EXISTS "Admin Full Access - posts" ON public.posts;
    CREATE POLICY "Admin Full Access - posts" ON public.posts
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- Messages & Notifications
    DROP POLICY IF EXISTS "Admin Full Access - messages" ON public.messages;
    CREATE POLICY "Admin Full Access - messages" ON public.messages
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    DROP POLICY IF EXISTS "Admin Full Access - notifications" ON public.notifications;
    CREATE POLICY "Admin Full Access - notifications" ON public.notifications
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- Logs
    DROP POLICY IF EXISTS "Admin Full Access - security_logs" ON public.security_logs;
    CREATE POLICY "Admin Full Access - security_logs" ON public.security_logs
        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));
END $$;

-- 4. Define Public/Member Policies
DO $$ 
BEGIN
    -- Allow anyone to submit applications
    DROP POLICY IF EXISTS "Public Intake - applications" ON public.applications;
    CREATE POLICY "Public Intake - applications" ON public.applications
        FOR INSERT TO public WITH CHECK (true);

    -- Allow anyone to register for hackathons
    DROP POLICY IF EXISTS "Public Intake - registrations" ON public.hackathon_registrations;
    CREATE POLICY "Public Intake - registrations" ON public.hackathon_registrations
        FOR INSERT TO public WITH CHECK (true);

    -- Allow anyone to view active events and settings
    DROP POLICY IF EXISTS "Public View - events" ON public.hackathon_events;
    CREATE POLICY "Public View - events" ON public.hackathon_events
        FOR SELECT TO public USING (is_active = true);

    DROP POLICY IF EXISTS "Public View - settings" ON public.hackathon_settings;
    CREATE POLICY "Public View - settings" ON public.hackathon_settings
        FOR SELECT TO public USING (true);

    -- Allow anyone to view published posts
    DROP POLICY IF EXISTS "Public View Posts" ON public.posts;
    CREATE POLICY "Public View Posts" ON public.posts
        FOR SELECT TO public USING (published = 1);

    -- Allow anyone to view notifications
    DROP POLICY IF EXISTS "Public View Notifications" ON public.notifications;
    CREATE POLICY "Public View Notifications" ON public.notifications
        FOR SELECT TO public USING (true);

    -- Allow members to view their own data
    DROP POLICY IF EXISTS "Members View Self" ON public.club_members;
    CREATE POLICY "Members View Self" ON public.club_members
        FOR SELECT TO authenticated USING (member_id::text = auth.uid()::text);

    -- Allow anyone to send messages to admin (if needed)
    DROP POLICY IF EXISTS "Secure Messaging" ON public.messages;
    CREATE POLICY "Secure Messaging" ON public.messages
        FOR ALL TO authenticated USING (sender_id = auth.uid()::text OR receiver_id = auth.uid()::text);

    -- Allow security logs insertion (for audit trail)
    DROP POLICY IF EXISTS "System Audit Trail" ON public.security_logs;
    CREATE POLICY "System Audit Trail" ON public.security_logs
        FOR INSERT TO public WITH CHECK (true);
END $$;

-- 5. Rate Limiting Function (PL/pgSQL)
-- Prevents database-level brute force
CREATE OR REPLACE FUNCTION check_request_limit(user_id_input UUID)
RETURNS BOOLEAN AS $$
DECLARE
    request_count INTEGER;
BEGIN
    SELECT count(*) INTO request_count 
    FROM security_logs 
    WHERE user_id = user_id_input::text 
    AND created_at > (now() - INTERVAL '1 minute');
    
    RETURN request_count < 100; -- Limit to 100 tactical ops per minute
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Structural Validation Triggers
CREATE OR REPLACE FUNCTION validate_post_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.published NOT IN (0, 1) THEN
        RAISE EXCEPTION 'Invalid publication status (0/1 required)';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_post
BEFORE INSERT OR UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION validate_post_status();

-- 7. Automated IP Blocking Trigger
CREATE OR REPLACE FUNCTION auto_block_malicious_identity()
RETURNS TRIGGER AS $$
BEGIN
    -- If 20 failures in 5 minutes, block the identity
    IF (SELECT count(*) FROM security_logs 
        WHERE user_id = NEW.user_id 
        AND event_type = 'login_failure' 
        AND created_at > (now() - INTERVAL '5 minutes')) >= 20 THEN
        
        INSERT INTO blocked_identities (identity_hash, reason, blocked_until)
        VALUES (NEW.user_id, 'Automatic Brute Force Mitigation', now() + INTERVAL '24 hours')
        ON CONFLICT (identity_hash) DO UPDATE 
        SET blocked_until = now() + INTERVAL '24 hours';
        
        RAISE NOTICE 'Identity % has been automatically blocked.', NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_auto_block
AFTER INSERT ON public.security_logs
FOR EACH ROW EXECUTE FUNCTION auto_block_malicious_identity();

-- =========================================================
-- LOAD BALANCING NOTE:
-- Supabase automatically handles read-replicas and 
-- connection pooling via Supavisor for high-concurrency.
-- =========================================================
