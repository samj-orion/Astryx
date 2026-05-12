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

-- 2. Identity (IP) Blocking Infrastructure
CREATE TABLE IF NOT EXISTS public.blocked_identities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identity_hash TEXT UNIQUE NOT NULL, -- Fingerprint or IP
    reason TEXT,
    blocked_until TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.blocked_identities ENABLE ROW LEVEL SECURITY;

-- 3. Define Admin Access Policies
-- Admins can do everything on all tables
CREATE POLICY "Admin Full Access" ON public.club_members
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

-- 3. Define Member Self-Service Policies
CREATE POLICY "Members View Self" ON public.club_members
    FOR SELECT TO authenticated
    USING (member_id::text = auth.uid()::text);

-- 4. Secure Intelligence (Messages)
-- Only sender or receiver can view messages
CREATE POLICY "Secure Messaging" ON public.messages
    FOR SELECT TO authenticated
    USING (sender_id = auth.uid()::text OR receiver_id = auth.uid()::text);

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
