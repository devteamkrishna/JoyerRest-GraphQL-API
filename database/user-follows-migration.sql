-- ============================================
-- Migration: Create user_follows table
-- Stores user follow relationships with status types
-- Note: There is also a 'follows' table in schema.sql, but this is a separate table as requested
-- ============================================

-- Create user_follows table
CREATE TABLE IF NOT EXISTS public.user_follows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    follower_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    status_type SMALLINT NOT NULL DEFAULT 2 CHECK (status_type IN (1, 2, 3, 4)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure a user can only follow another user once
    UNIQUE(follower_id, following_id),
    
    -- Prevent self-follow
    CONSTRAINT check_no_self_follow CHECK (follower_id != following_id)
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_user_follows_follower_id ON public.user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_id ON public.user_follows(following_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_status_type ON public.user_follows(status_type);
CREATE INDEX IF NOT EXISTS idx_user_follows_created_at ON public.user_follows(created_at DESC);

-- Add composite index for common queries (who is following a user, who a user is following)
CREATE INDEX IF NOT EXISTS idx_user_follows_follower_status ON public.user_follows(follower_id, status_type);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_status ON public.user_follows(following_id, status_type);

-- Add comment to table
COMMENT ON TABLE public.user_follows IS 'Stores user follow relationships';
COMMENT ON COLUMN public.user_follows.status_type IS '1 = requested, 2 = accepted, 3 = not accepted, 4 = blocked';

