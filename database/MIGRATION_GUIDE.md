# Database Migration Guide

## Quick Start

The easiest way to run the migration is through the Supabase Dashboard.

## Step-by-Step Instructions

### 1. Open Supabase Dashboard
- Go to: https://app.supabase.com
- Select your project

### 2. Open SQL Editor
- Click **"SQL Editor"** in the left sidebar
- Click **"New query"** button

### 3. Copy Migration SQL
Run this command to view the schema:
```bash
npm run db:show
```

Or open the file directly:
```bash
cat database/schema.sql
```

### 4. Paste and Run
- Copy the **entire contents** of `database/schema.sql`
- Paste into the SQL Editor
- Click **"Run"** button (or press `Ctrl+Enter` / `Cmd+Enter`)

### 5. Verify Migration
After running, verify the tables were created:

**Option A: Via Table Editor**
- Go to **"Table Editor"** in left sidebar
- You should see these tables:
  - ✅ `user_profiles`
  - ✅ `user_settings`
  - ✅ `follows`

**Option B: Via SQL Query**
Run this in SQL Editor:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('user_profiles', 'user_settings', 'follows');
```

You should see 3 rows returned.

## What Gets Created

### Tables
- ✅ `user_profiles` - User registration data (username, mobile, country_code, etc.)
- ✅ `user_settings` - User preferences and settings
- ✅ `follows` - Follower/following relationships

### Functions
- ✅ `handle_new_user()` - Auto-creates profile when user signs up
- ✅ `update_updated_at_column()` - Auto-updates timestamps

### Triggers
- ✅ `on_auth_user_created` - Fires when new user is created
- ✅ `update_user_profiles_updated_at` - Updates timestamp on profile changes
- ✅ `update_user_settings_updated_at` - Updates timestamp on settings changes
- ✅ `update_follows_updated_at` - Updates timestamp on follow changes

### Views
- ✅ `user_stats` - View for follower/following counts

### Security
- ✅ Row Level Security (RLS) policies enabled
- ✅ Users can only modify their own data

## Troubleshooting

### "relation already exists"
The tables already exist. This is safe - the migration uses `CREATE TABLE IF NOT EXISTS`.

### "permission denied"
- Make sure you're logged into Supabase Dashboard with proper permissions
- Or ensure you're using the service role key if running programmatically

### "function does not exist"
Some functions might need to be created in order. The schema.sql handles this, but if issues persist:
1. Run the migration in smaller chunks
2. Check the Supabase logs for specific errors

## Alternative: Using psql

If you have direct database access:

```bash
# Get connection string from Supabase Dashboard
# Settings → Database → Connection string

psql "postgresql://postgres:[YOUR-PASSWORD]@[YOUR-HOST]:5432/postgres" -f database/schema.sql
```

## Verification Queries

After migration, run these to verify:

```sql
-- Check tables
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('user_profiles', 'user_settings', 'follows');
-- Should return: 3

-- Check functions
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('handle_new_user', 'update_updated_at_column');
-- Should return: 2 rows

-- Check triggers
SELECT trigger_name FROM information_schema.triggers 
WHERE trigger_schema = 'public';
-- Should return: 4 triggers
```

## Next Steps

After migration:
1. ✅ Tables are ready
2. ✅ Triggers will auto-create profiles on user registration
3. ✅ Your register API will work with the new schema
4. ✅ Test registration: `POST /api/auth/register`

