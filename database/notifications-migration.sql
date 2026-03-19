-- ============================================
-- Migration: Create notifications table
-- Stores per-user notification preference toggles
-- ============================================

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- The logged-in user these preferences belong to
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,

    all_joys   BOOLEAN DEFAULT TRUE,
    posts      BOOLEAN DEFAULT TRUE,
    stories    BOOLEAN DEFAULT TRUE,
    deals      BOOLEAN DEFAULT TRUE,
    reactions  BOOLEAN DEFAULT TRUE,
    streaming  BOOLEAN DEFAULT TRUE,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Ensure one row per user
    UNIQUE (user_id)
);

-- Index for quick lookup by user
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

COMMENT ON TABLE public.notifications IS 'Per-user notification preference toggles';


