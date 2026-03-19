-- ============================================
-- Verification Query: Check if complete-register migration is applied
-- Run this in Supabase SQL Editor to verify
-- ============================================

-- Check if joyer_location column exists
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
  AND column_name = 'joyer_location';

-- Check if title_id column exists
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
  AND column_name = 'title_id';

-- Check if check_joyer_status constraint exists
SELECT 
    constraint_name, 
    constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'user_profiles' 
  AND constraint_name = 'check_joyer_status';

-- Check if indexes exist
SELECT 
    indexname, 
    indexdef
FROM pg_indexes 
WHERE tablename = 'user_profiles' 
  AND indexname IN ('idx_user_profiles_title_id', 'idx_user_profiles_joyer_location');

-- Summary: All columns and constraints should be present
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'joyer_location'
        ) THEN '✅ joyer_location column exists'
        ELSE '❌ joyer_location column MISSING'
    END as joyer_location_status,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'user_profiles' AND column_name = 'title_id'
        ) THEN '✅ title_id column exists'
        ELSE '❌ title_id column MISSING'
    END as title_id_status,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE table_name = 'user_profiles' AND constraint_name = 'check_joyer_status'
        ) THEN '✅ check_joyer_status constraint exists'
        ELSE '❌ check_joyer_status constraint MISSING'
    END as constraint_status;

