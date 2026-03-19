-- ============================================
-- Migration: Add mobile and country_code columns to password_reset_otps
-- This allows storing OTPs for mobile-based registration
-- ============================================

-- Step 1: Add mobile column
ALTER TABLE public.password_reset_otps 
ADD COLUMN IF NOT EXISTS mobile VARCHAR(20);

-- Step 2: Add country_code column
ALTER TABLE public.password_reset_otps 
ADD COLUMN IF NOT EXISTS country_code VARCHAR(10);

-- Step 3: Make email nullable (since mobile registration won't have email)
ALTER TABLE public.password_reset_otps 
ALTER COLUMN email DROP NOT NULL;

-- Step 4: Add constraint to ensure either email or mobile is provided
ALTER TABLE public.password_reset_otps 
DROP CONSTRAINT IF EXISTS check_email_or_mobile;

ALTER TABLE public.password_reset_otps 
ADD CONSTRAINT check_email_or_mobile 
CHECK (email IS NOT NULL OR mobile IS NOT NULL);

-- Step 5: Add indexes for mobile lookups
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_mobile ON public.password_reset_otps(mobile);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_country_code ON public.password_reset_otps(country_code);

