-- ============================================
-- Migration: Create user_notifications table
-- Stores individual notification records between users
-- ============================================

CREATE TABLE IF NOT EXISTS public.user_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- The logged-in user (owner of this notification in their list)
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,

    -- The user who triggered / is related to this notification
    notified_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,

    description TEXT,

    -- 0 = unseen, 1 = seen
    status_seen SMALLINT NOT NULL DEFAULT 0 CHECK (status_seen IN (0, 1)),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_notifications_user_id ON public.user_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_notified_user_id ON public.user_notifications(notified_user_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_status_seen ON public.user_notifications(status_seen);
CREATE INDEX IF NOT EXISTS idx_user_notifications_created_at ON public.user_notifications(created_at DESC);

COMMENT ON TABLE public.user_notifications IS 'Stores individual notification records between users';
COMMENT ON COLUMN public.user_notifications.status_seen IS '0 = unseen, 1 = seen';


