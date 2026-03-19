-- ============================================
-- Migration: Create joy_posts table
-- Stores user posts with draft/publish status
-- ============================================

-- Create joy_posts table
CREATE TABLE IF NOT EXISTS public.joy_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    post_type VARCHAR(50),
    description TEXT,
    image TEXT,
    status_type INTEGER NOT NULL DEFAULT 1 CHECK (status_type IN (1, 2)),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Comments:
    -- status_type: 1 => 'draft', 2 => 'publish'
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_joy_posts_user_id ON public.joy_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_joy_posts_status_type ON public.joy_posts(status_type);
CREATE INDEX IF NOT EXISTS idx_joy_posts_post_type ON public.joy_posts(post_type);
CREATE INDEX IF NOT EXISTS idx_joy_posts_created_at ON public.joy_posts(created_at DESC);

-- Add comment to table
COMMENT ON TABLE public.joy_posts IS 'Stores user posts with draft/publish status';
COMMENT ON COLUMN public.joy_posts.status_type IS '1 = draft, 2 = publish';

