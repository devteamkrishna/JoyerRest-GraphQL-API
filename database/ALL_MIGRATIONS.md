# All Database Migrations

This document lists all database migrations that need to be run for the Joyer API.

## Migration Order

Run migrations in this order:

1. **Base Schema** - `schema.sql` (if not already run)
2. **Password Reset Schema** - `password-reset-schema.sql`
3. **Registration OTP Migration** - `registration-otp-migration.sql`
4. **Complete Register Migration** - `complete-register-migration.sql`
5. **Posts and Follows Migration** - `posts-and-follows-migration.sql` (or individual files)

## Migration Files

### 1. Base Schema (`schema.sql`)
**Purpose:** Creates the base database structure
- `user_profiles` table
- `user_settings` table
- `follows` table
- Triggers and functions
- RLS policies

**Status:** Should already be applied if you have existing user data

---

### 2. Password Reset Schema (`password-reset-schema.sql`)
**Purpose:** Creates the password reset OTPs table
- `password_reset_otps` table
- Indexes
- RLS policies
- Cleanup function

**Run this if:** You need password reset functionality

---

### 3. Registration OTP Migration (`registration-otp-migration.sql`)
**Purpose:** Updates `password_reset_otps` table to support registration flow
- Adds `purpose` column (password_reset | registration)
- Adds `username` column
- Makes `user_id` nullable
- Updates RLS policies

**Run this if:** You want to use the 3-step registration flow

**Changes:**
- ✅ Adds `purpose` VARCHAR(50) column
- ✅ Adds `username` VARCHAR(50) column
- ✅ Makes `user_id` nullable
- ✅ Adds check constraint for `purpose`
- ✅ Adds indexes
- ✅ Updates RLS policy for NULL user_id

---

### 4. Complete Register Migration (`complete-register-migration.sql`)
**Purpose:** Adds fields for profile completion
- Adds `joyer_location` column
- Adds `title_id` column
- Updates `joyer_status` constraint

**Run this if:** You want to use the `complete-register` API

**Changes:**
- ✅ Adds `joyer_location` VARCHAR(255) column
- ✅ Adds `title_id` UUID column
- ✅ Updates `joyer_status` constraint (Classic, Celebrity, Proficient, Leader, Provider)
- ✅ Adds indexes

---

## How to Run Migrations

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy the contents of each migration file
4. Paste and run them **in order**
5. Verify each migration completed successfully

### Option 2: Using Supabase CLI

```bash
# If you have Supabase CLI installed
supabase db reset
supabase db push
```

### Option 3: Using psql

```bash
# Connect to your database
psql -h your-db-host -U postgres -d postgres

# Run migrations in order
\i database/schema.sql
\i database/password-reset-schema.sql
\i database/registration-otp-migration.sql
\i database/complete-register-migration.sql
```

---

## Migration Checklist

### ✅ Step 1: Base Schema
- [ ] Run `schema.sql`
- [ ] Verify `user_profiles` table exists
- [ ] Verify `user_settings` table exists
- [ ] Verify `follows` table exists

### ✅ Step 2: Password Reset
- [ ] Run `password-reset-schema.sql`
- [ ] Verify `password_reset_otps` table exists
- [ ] Verify indexes are created
- [ ] Verify RLS policies are set

### ✅ Step 3: Registration OTP Support
- [ ] Run `registration-otp-migration.sql`
- [ ] Verify `purpose` column exists in `password_reset_otps`
- [ ] Verify `username` column exists in `password_reset_otps`
- [ ] Verify `user_id` is nullable
- [ ] Verify constraint `check_purpose` exists

### ✅ Step 4: Complete Register
- [ ] Run `complete-register-migration.sql`
- [ ] Verify `joyer_location` column exists in `user_profiles`
- [ ] Verify `title_id` column exists in `user_profiles`
- [ ] Verify `check_joyer_status` constraint exists
- [ ] Verify indexes are created

### ✅ Step 5: Posts and Follows
- [ ] Run `posts-and-follows-migration.sql` (or individual migration files)
- [ ] Verify `joy_posts` table exists
- [ ] Verify `post_likes` table exists
- [ ] Verify `user_follows` table exists
- [ ] Verify foreign keys are set correctly
- [ ] Verify indexes are created

---

## Verification Queries

After running migrations, verify with these queries:

### Check password_reset_otps table structure
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'password_reset_otps'
ORDER BY ordinal_position;
```

### Check user_profiles table structure
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;
```

### Check constraints
```sql
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name IN ('user_profiles', 'password_reset_otps');
```

### Check indexes
```sql
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename IN ('user_profiles', 'password_reset_otps');
```

---

## Rollback (If Needed)

If you need to rollback a migration:

### Rollback Complete Register Migration
```sql
-- Remove columns
ALTER TABLE public.user_profiles DROP COLUMN IF EXISTS joyer_location;
ALTER TABLE public.user_profiles DROP COLUMN IF EXISTS title_id;

-- Drop indexes
DROP INDEX IF EXISTS idx_user_profiles_title_id;
DROP INDEX IF EXISTS idx_user_profiles_joyer_location;

-- Restore old constraint (if needed)
ALTER TABLE public.user_profiles 
DROP CONSTRAINT IF EXISTS check_joyer_status;
```

### Rollback Registration OTP Migration
```sql
-- Remove columns
ALTER TABLE public.password_reset_otps DROP COLUMN IF EXISTS purpose;
ALTER TABLE public.password_reset_otps DROP COLUMN IF EXISTS username;

-- Make user_id NOT NULL again
ALTER TABLE public.password_reset_otps 
ALTER COLUMN user_id SET NOT NULL;

-- Drop indexes
DROP INDEX IF EXISTS idx_password_reset_otps_purpose;
DROP INDEX IF EXISTS idx_password_reset_otps_username;
```

---

### 5. Posts and Follows Migration (`posts-and-follows-migration.sql`)
**Purpose:** Creates tables for posts, likes, and user follows
- `joy_posts` table - stores user posts with draft/publish status
- `post_likes` table - stores post likes/reactions
- `user_follows` table - stores user follow relationships

**Run this if:** You need posts, likes, and follows functionality

**Changes:**
- ✅ Creates `joy_posts` table with `status_type` (1 = draft, 2 = publish)
- ✅ Creates `post_likes` table with foreign key to `joy_posts`
- ✅ Creates `user_follows` table with `status_type` (1 = requested, 2 = accepted, 3 = not accepted, 4 = blocked)
- ✅ Adds indexes for performance
- ✅ Adds unique constraints to prevent duplicate likes/follows
- ✅ Adds check constraint to prevent self-follow

**Note:** There is also a `follows` table in `schema.sql`. The `user_follows` table is separate as requested.

**Individual Migration Files:**
- `joy-posts-migration.sql` - Creates only `joy_posts` table
- `post-likes-migration.sql` - Creates only `post_likes` table
- `user-follows-migration.sql` - Creates only `user_follows` table

---

## Notes

1. **Idempotency:** All migrations use `IF NOT EXISTS` and `IF EXISTS` clauses, so they can be run multiple times safely.

2. **Order Matters:** Run migrations in the specified order to avoid dependency issues.

3. **Backup First:** Always backup your database before running migrations in production.

4. **Test Environment:** Test migrations in a development/staging environment first.

5. **Foreign Keys:** The `title_id` field is ready for a foreign key constraint. Uncomment the constraint in `complete-register-migration.sql` if you have a `titles` table.

6. **Posts Tables:** The `post_likes` table has a foreign key to `joy_posts`, so ensure `joy_posts` is created first if running individual migration files.

---

## Quick Start

If you're setting up a fresh database, run all migrations in this order:

```sql
-- 1. Base schema
\i database/schema.sql

-- 2. Password reset
\i database/password-reset-schema.sql

-- 3. Registration OTP support
\i database/registration-otp-migration.sql

-- 4. Complete register
\i database/complete-register-migration.sql

-- 5. Posts and follows
\i database/posts-and-follows-migration.sql
```

