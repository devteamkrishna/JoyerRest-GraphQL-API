-- ============================================
-- Add Additional Fields for Login API
-- Extends user_profiles table with missing fields
-- ============================================

-- Add missing columns to user_profiles table
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS location VARCHAR(255),
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_oath_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_skipped BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_identity_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_status_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS admin_role UUID,
ADD COLUMN IF NOT EXISTS profile_picture JSONB,
ADD COLUMN IF NOT EXISTS background_picture JSONB;

-- Create index for is_deleted for faster queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_deleted ON public.user_profiles(is_deleted);

-- Create index for admin_role if needed
CREATE INDEX IF NOT EXISTS idx_user_profiles_admin_role ON public.user_profiles(admin_role);

-- Add comment to columns
COMMENT ON COLUMN public.user_profiles.date_of_birth IS 'User date of birth';
COMMENT ON COLUMN public.user_profiles.location IS 'User location';
COMMENT ON COLUMN public.user_profiles.is_deleted IS 'Soft delete flag';
COMMENT ON COLUMN public.user_profiles.is_oath_verified IS 'OAuth verification status';
COMMENT ON COLUMN public.user_profiles.is_skipped IS 'Profile completion skipped flag';
COMMENT ON COLUMN public.user_profiles.is_identity_verified IS 'Identity verification status';
COMMENT ON COLUMN public.user_profiles.is_status_verified IS 'Status verification flag';
COMMENT ON COLUMN public.user_profiles.admin_role IS 'Admin role reference';
COMMENT ON COLUMN public.user_profiles.profile_picture IS 'Profile picture data: {current, url, path}';
COMMENT ON COLUMN public.user_profiles.background_picture IS 'Background picture data: {current, url, path}';

-- Example structure for profile_picture JSONB:
-- {
--   "current": "media-id-uuid",
--   "url": "https://example.com/image.jpg",
--   "path": "/uploads/profile/image.jpg"
-- }

-- Example structure for background_picture JSONB:
-- {
--   "current": "media-id-uuid",
--   "url": "https://example.com/bg.jpg",
--   "path": "/uploads/background/bg.jpg"
-- }


