-- =========================================================
-- ASTRYX FULL SYSTEM INITIALIZATION (v1.2)
-- Unified Schema, Security (RLS), and Automation
-- =========================================================

-- 0. Core Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Table Definitions

-- [USER_ROLES] Tactical access mapping
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT CHECK (role IN ('admin', 'member')) DEFAULT 'member',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id, role)
);

-- [CLUB_MEMBERS] Verified operative directory
CREATE TABLE IF NOT EXISTS public.club_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    member_id TEXT UNIQUE NOT NULL, -- Format: ASTX-XXXXXX
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT DEFAULT 'Member',
    password_hash TEXT,
    can_write_post BOOLEAN DEFAULT false,
    can_manage_events BOOLEAN DEFAULT false,
    can_take_attendance BOOLEAN DEFAULT false,
    domain TEXT, -- Skills/Interests summary
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [APPLICATIONS] Intake pipeline for prospective members
CREATE TABLE IF NOT EXISTS public.applications (
    id TEXT PRIMARY KEY, -- Human-readable ID from frontend
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    dob DATE,
    college TEXT,
    year TEXT,
    branch TEXT,
    interests TEXT[],
    experience TEXT,
    why_join TEXT,
    github_url TEXT,
    linkedin_url TEXT,
    portfolio_url TEXT,
    skills TEXT[],
    referral_source TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [HACKATHON_REGISTRATIONS] Multi-event team registrations
CREATE TABLE IF NOT EXISTS public.hackathon_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    registration_id TEXT UNIQUE NOT NULL, -- Format: ATX-XXXX
    team_name TEXT NOT NULL,
    team_size INTEGER,
    payment_ref TEXT,
    payment_slip_url TEXT,
    l_name TEXT,
    l_email TEXT,
    l_phone TEXT,
    l_college TEXT,
    password TEXT, -- Encrypted team access key
    event_id UUID,
    dynamic_data JSONB,
    status TEXT DEFAULT 'pending',
    score INTEGER DEFAULT 0,
    m2_name TEXT, m2_email TEXT, m2_phone TEXT, m2_college TEXT,
    m3_name TEXT, m3_email TEXT, m3_phone TEXT, m3_college TEXT,
    m4_name TEXT, m4_email TEXT, m4_phone TEXT, m4_college TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [POSTS] Archive of official protocol transmissions (Blog)
CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    summary TEXT,
    content TEXT,
    author_name TEXT,
    cover_emoji TEXT,
    tags TEXT, -- Comma-separated
    published INTEGER DEFAULT 0, -- 0: Draft, 1: Active
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [MESSAGES] Encrypted intelligence links
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id TEXT,
    receiver_id TEXT,
    content TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [NOTIFICATIONS] Real-time transmission feed
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    target_id TEXT, -- Member ID or 'all'
    content TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [SECURITY_LOGS] Audit trail for system integrity
CREATE TABLE IF NOT EXISTS public.security_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type TEXT,
    severity TEXT,
    user_id TEXT,
    details JSONB,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [HACKATHON_EVENTS] Dynamic operational nodes
CREATE TABLE IF NOT EXISTS public.hackathon_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    event_date TEXT,
    event_location TEXT,
    banner_url TEXT,
    qr_code_url TEXT,
    registration_fee TEXT,
    form_config JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [HACKATHON_SETTINGS] Global legacy configuration
CREATE TABLE IF NOT EXISTS public.hackathon_settings (
    id TEXT PRIMARY KEY, -- 'current_event'
    event_name TEXT,
    event_date TEXT,
    event_location TEXT,
    min_team_size INTEGER,
    max_team_size INTEGER,
    registration_fee TEXT,
    qr_code_url TEXT,
    banner_url TEXT,
    registration_open BOOLEAN,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- [BLOCKED_IDENTITIES] Brute-force mitigation vault
CREATE TABLE IF NOT EXISTS public.blocked_identities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identity_hash TEXT UNIQUE NOT NULL,
    reason TEXT,
    blocked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Security (RLS) Protocol
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathon_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_identities ENABLE ROW LEVEL SECURITY;

-- 3. Row Level Security Policies
DO $$ 
BEGIN
    -- [ADMIN PRIVILEGES]
    EXECUTE 'DROP POLICY IF EXISTS "Admin Full Access" ON public.applications';
    CREATE POLICY "Admin Full Access" ON public.applications FOR ALL TO authenticated 
        USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    EXECUTE 'DROP POLICY IF EXISTS "Admin Full Access" ON public.club_members';
    CREATE POLICY "Admin Full Access" ON public.club_members FOR ALL TO authenticated 
        USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    EXECUTE 'DROP POLICY IF EXISTS "Admin Full Access" ON public.hackathon_registrations';
    CREATE POLICY "Admin Full Access" ON public.hackathon_registrations FOR ALL TO authenticated 
        USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin'));

    -- [PUBLIC ACCESS]
    EXECUTE 'DROP POLICY IF EXISTS "Public Intake" ON public.applications';
    CREATE POLICY "Public Intake" ON public.applications FOR INSERT TO public WITH CHECK (true);

    EXECUTE 'DROP POLICY IF EXISTS "Public Intake" ON public.hackathon_registrations';
    CREATE POLICY "Public Intake" ON public.hackathon_registrations FOR INSERT TO public WITH CHECK (true);

    EXECUTE 'DROP POLICY IF EXISTS "Public View Archive" ON public.posts';
    CREATE POLICY "Public View Archive" ON public.posts FOR SELECT TO public USING (published = 1);
END $$;

-- 4. Automation & Integrity Triggers

-- Trigger: Ensure valid post publication status
CREATE OR REPLACE FUNCTION validate_post_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.published NOT IN (0, 1) THEN
        RAISE EXCEPTION 'Invalid publication status (0/1 required)';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_post ON public.posts;
CREATE TRIGGER trg_validate_post
BEFORE INSERT OR UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION validate_post_status();

-- Trigger: Automated IP blocking on repeated failures
CREATE OR REPLACE FUNCTION auto_block_malicious_identity()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT count(*) FROM security_logs 
        WHERE user_id = NEW.user_id 
        AND event_type = 'login_failure' 
        AND created_at > (now() - INTERVAL '5 minutes')) >= 10 THEN
        
        INSERT INTO blocked_identities (identity_hash, reason, blocked_until)
        VALUES (NEW.user_id, 'Automatic Brute Force Mitigation', now() + INTERVAL '24 hours')
        ON CONFLICT (identity_hash) DO UPDATE 
        SET blocked_until = now() + INTERVAL '24 hours';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_security_monitor ON public.security_logs;
CREATE TRIGGER trg_security_monitor
AFTER INSERT ON public.security_logs
FOR EACH ROW EXECUTE FUNCTION auto_block_malicious_identity();
