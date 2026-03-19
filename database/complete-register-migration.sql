-- ============================================
-- Migration: Add fields for complete-register API
-- Adds joyer_location, title_id, and background_picture to user_profiles table
-- Updates joyer_status constraint
-- ============================================

-- Add joyer_location field for user's location
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS joyer_location VARCHAR(255);

-- Add title_id field (foreign key to titles table)
-- Note: If you have a titles table, add the foreign key constraint
-- Using VARCHAR to support simple IDs (string, integer, UUID, etc.)
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS title_id VARCHAR(255);

-- Add background_picture field for header picture (JSONB)
-- Stores header picture data: {url: "https://..."}
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS background_picture JSONB;

-- Update joyer_status constraint to allow new values
-- Drop existing constraint if it exists
ALTER TABLE public.user_profiles 
DROP CONSTRAINT IF EXISTS check_joyer_status;

-- Add new constraint with correct values
ALTER TABLE public.user_profiles 
ADD CONSTRAINT check_joyer_status 
CHECK (joyer_status IN ('Classic', 'Celebrity', 'Proficient', 'Leader', 'Provider', 'active'));

-- Add index for title_id for better query performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_title_id ON public.user_profiles(title_id);

-- Add index for joyer_location for better query performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_joyer_location ON public.user_profiles(joyer_location);

-- If you have a titles table, uncomment and modify the following:
-- ALTER TABLE public.user_profiles 
-- ADD CONSTRAINT fk_user_profiles_title 
-- FOREIGN KEY (title_id) REFERENCES public.titles(id) ON DELETE SET NULL;

