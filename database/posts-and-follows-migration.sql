-- ============================================
-- Migration: Create posts and follows tables
-- Combines joy_posts, post_likes, and user_follows migrations
-- Run this file to create all three tables at once
-- ============================================

-- ============================================
-- 1. Create joy_posts table
-- ============================================
CREATE TABLE IF NOT EXISTS public.joy_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    post_type VARCHAR(50),
    description TEXT,
    image TEXT,
    status_type INTEGER NOT NULL DEFAULT 1 CHECK (status_type IN (1, 2)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_joy_posts_user_id ON public.joy_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_joy_posts_status_type ON public.joy_posts(status_type);
CREATE INDEX IF NOT EXISTS idx_joy_posts_post_type ON public.joy_posts(post_type);
CREATE INDEX IF NOT EXISTS idx_joy_posts_created_at ON public.joy_posts(created_at DESC);

COMMENT ON TABLE public.joy_posts IS 'Stores user posts with draft/publish status';
COMMENT ON COLUMN public.joy_posts.status_type IS '1 = draft, 2 = publish';

-- ============================================
-- 2. Create post_likes table
-- ============================================
CREATE TABLE IF NOT EXISTS public.post_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.joy_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    post_reactions VARCHAR(50),
    status_type INTEGER NOT NULL DEFAULT 1 CHECK (status_type IN (1, 2)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON public.post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON public.post_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_status_type ON public.post_likes(status_type);
CREATE INDEX IF NOT EXISTS idx_post_likes_created_at ON public.post_likes(created_at DESC);

COMMENT ON TABLE public.post_likes IS 'Stores post likes/reactions';
COMMENT ON COLUMN public.post_likes.status_type IS '1 & 2 (status values)';
COMMENT ON COLUMN public.post_likes.post_reactions IS 'Type of reaction (like, love, etc.)';

-- ============================================
-- 3. Create user_follows table
-- ============================================
CREATE TABLE IF NOT EXISTS public.user_follows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    follower_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    status_type SMALLINT NOT NULL DEFAULT 2 CHECK (status_type IN (1, 2, 3, 4)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(follower_id, following_id),
    CONSTRAINT check_no_self_follow CHECK (follower_id != following_id)
);

CREATE INDEX IF NOT EXISTS idx_user_follows_follower_id ON public.user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_id ON public.user_follows(following_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_status_type ON public.user_follows(status_type);
CREATE INDEX IF NOT EXISTS idx_user_follows_created_at ON public.user_follows(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower_status ON public.user_follows(follower_id, status_type);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_status ON public.user_follows(following_id, status_type);

COMMENT ON TABLE public.user_follows IS 'Stores user follow relationships';
COMMENT ON COLUMN public.user_follows.status_type IS '1 = requested, 2 = accepted, 3 = not accepted, 4 = blocked';

