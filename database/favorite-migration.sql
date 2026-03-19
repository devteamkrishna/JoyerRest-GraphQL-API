-- ============================================
-- Migration: Create favorite table
-- Stores which users have favorited other users
-- ============================================

CREATE TABLE IF NOT EXISTS public.favorite (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- The logged-in user who favorites someone
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    -- The user being favorited
    favorite_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    -- 1 = yes, 2 = no
    status_type SMALLINT NOT NULL DEFAULT 1 CHECK (status_type IN (1, 2)),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- Prevent self-favorite
    CONSTRAINT check_no_self_favorite CHECK (user_id <> favorite_user_id),
    -- Ensure a user only has one favorite record per target user
    UNIQUE (user_id, favorite_user_id)
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_favorite_user_id ON public.favorite(user_id);
CREATE INDEX IF NOT EXISTS idx_favorite_favorite_user_id ON public.favorite(favorite_user_id);
CREATE INDEX IF NOT EXISTS idx_favorite_status_type ON public.favorite(status_type);

COMMENT ON TABLE public.favorite IS 'Stores which users have favorited other users';
COMMENT ON COLUMN public.favorite.status_type IS '1 = yes, 2 = no';


