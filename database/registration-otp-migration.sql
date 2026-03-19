-- ============================================
-- Migration: Make user_id nullable in password_reset_otps
-- This allows using the table for registration OTPs (before user exists)
-- ============================================

-- Step 1: Add purpose/type field to distinguish between password reset and registration
ALTER TABLE public.password_reset_otps 
ADD COLUMN IF NOT EXISTS purpose VARCHAR(50) DEFAULT 'password_reset';

-- Step 2: Add username field for registration OTPs (to store username before user creation)
ALTER TABLE public.password_reset_otps 
ADD COLUMN IF NOT EXISTS username VARCHAR(50);

-- Step 3: Update existing records to have purpose = 'password_reset'
UPDATE public.password_reset_otps 
SET purpose = 'password_reset' 
WHERE purpose IS NULL;

-- Step 4: Make user_id nullable (for registration OTPs where user doesn't exist yet)
-- Note: PostgreSQL allows NULL in foreign key columns by default
-- The existing foreign key constraint will work with NULL values
ALTER TABLE public.password_reset_otps 
ALTER COLUMN user_id DROP NOT NULL;

-- Step 5: Add check constraint to ensure purpose is valid
-- Drop constraint if it exists first (for idempotency)
ALTER TABLE public.password_reset_otps 
DROP CONSTRAINT IF EXISTS check_purpose;

ALTER TABLE public.password_reset_otps 
ADD CONSTRAINT check_purpose 
CHECK (purpose IN ('password_reset', 'registration'));

-- Step 6: Add indexes for new fields
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_purpose ON public.password_reset_otps(purpose);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_username ON public.password_reset_otps(username);

-- Step 7: Update RLS policies to handle NULL user_id for registration OTPs
-- Drop existing policy and recreate it to handle NULL user_id
DROP POLICY IF EXISTS "Users can view their own reset codes" ON public.password_reset_otps;

-- Recreate policy that allows viewing when user_id matches OR when user_id is NULL (registration OTPs)
CREATE POLICY "Users can view their own reset codes"
    ON public.password_reset_otps FOR SELECT
    USING (auth.uid() = user_id OR user_id IS NULL);

-- The existing INSERT and UPDATE policies should work fine as they use WITH CHECK (true)
-- But let's verify they exist and are correct
-- Note: The existing policies from password-reset-schema.sql should already allow inserts/updates

