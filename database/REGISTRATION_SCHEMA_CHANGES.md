# Registration Schema Changes for Supabase DB

## Overview
To support the 3-step registration flow, we need to modify the `password_reset_otps` table to support registration OTPs (where users don't exist yet).

## Required Migration

**File:** `database/registration-otp-migration.sql`

## Schema Changes Summary

### 1. New Columns Added to `password_reset_otps` Table

| Column | Type | Description |
|--------|------|-------------|
| `purpose` | VARCHAR(50) | Distinguishes between 'password_reset' and 'registration' OTPs |
| `username` | VARCHAR(50) | Stores username during registration (before user exists) |

### 2. Modified Columns

| Column | Change | Reason |
|--------|--------|--------|
| `user_id` | Made **NULLABLE** | Registration OTPs are created before user exists, so `user_id` will be NULL initially |

### 3. New Constraints

- **Check Constraint**: `purpose` must be either 'password_reset' or 'registration'

### 4. New Indexes

- `idx_password_reset_otps_purpose` - For filtering by purpose
- `idx_password_reset_otps_username` - For username lookups during registration

### 5. Updated RLS Policies

- **SELECT Policy**: Updated to allow viewing OTPs when `user_id` matches OR when `user_id` is NULL (for registration OTPs)

## Migration Steps

1. **Run the migration file** in Supabase SQL Editor:
   ```sql
   -- Copy and paste contents of database/registration-otp-migration.sql
   ```

2. **Verify the changes**:
   ```sql
   -- Check columns
   SELECT column_name, data_type, is_nullable 
   FROM information_schema.columns 
   WHERE table_name = 'password_reset_otps';
   
   -- Check constraints
   SELECT constraint_name, constraint_type 
   FROM information_schema.table_constraints 
   WHERE table_name = 'password_reset_otps';
   
   -- Check indexes
   SELECT indexname, indexdef 
   FROM pg_indexes 
   WHERE tablename = 'password_reset_otps';
   ```

## Table Structure After Migration

```sql
CREATE TABLE public.password_reset_otps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,  -- NOW NULLABLE
    email VARCHAR(255) NOT NULL,
    username VARCHAR(50),  -- NEW COLUMN
    otp_code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT false,
    purpose VARCHAR(50) DEFAULT 'password_reset',  -- NEW COLUMN
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT check_purpose CHECK (purpose IN ('password_reset', 'registration'))
);
```

## Important Notes

1. **Foreign Key Constraint**: The existing foreign key on `user_id` will still work with NULL values. PostgreSQL allows NULL in foreign key columns.

2. **Backward Compatibility**: Existing password reset OTPs will have:
   - `purpose = 'password_reset'`
   - `user_id` = existing user ID
   - `username` = NULL

3. **Registration OTPs** will have:
   - `purpose = 'registration'`
   - `user_id` = NULL (initially, updated after user creation)
   - `username` = username from step 1

4. **RLS Policies**: The updated SELECT policy allows viewing registration OTPs (where `user_id IS NULL`) which is necessary for the registration flow.

## No Other Schema Changes Required

✅ **No changes needed** to:
- `user_profiles` table
- `user_settings` table
- `auth.users` table (Supabase managed)
- Any other tables

The migration only modifies the `password_reset_otps` table to support both password reset and registration flows.

