-- ============================================
-- Migration: Create post_likes table
-- Stores post likes/reactions with foreign key to joy_posts
-- ============================================

-- Create post_likes table
CREATE TABLE IF NOT EXISTS public.post_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.joy_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    post_reactions VARCHAR(50),
    status_type INTEGER NOT NULL DEFAULT 1 CHECK (status_type IN (1, 2)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure a user can only like a post once
    UNIQUE(post_id, user_id)
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON public.post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON public.post_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_status_type ON public.post_likes(status_type);
CREATE INDEX IF NOT EXISTS idx_post_likes_created_at ON public.post_likes(created_at DESC);

-- Add comment to table
COMMENT ON TABLE public.post_likes IS 'Stores post likes/reactions';
COMMENT ON COLUMN public.post_likes.status_type IS '1 & 2 (status values)';
COMMENT ON COLUMN public.post_likes.post_reactions IS 'Type of reaction (like, love, etc.)';

