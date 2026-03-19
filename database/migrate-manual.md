# Manual Migration Instructions

Since Supabase CLI is not available, you can run the migration manually through the Supabase Dashboard.

## Option 1: Supabase Dashboard (Recommended)

1. **Go to your Supabase project dashboard**
   - Visit: https://app.supabase.com
   - Select your project

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New query"

3. **Copy and paste the migration**
   - Open `database/schema.sql` in your editor
   - Copy the entire contents
   - Paste into the SQL Editor

4. **Run the migration**
   - Click "Run" or press `Ctrl+Enter` (Windows/Linux) or `Cmd+Enter` (Mac)
   - Wait for the execution to complete

5. **Verify the migration**
   - Go to "Table Editor" in the left sidebar
   - You should see:
     - `user_profiles`
     - `user_settings`
     - `follows`
   - Check "Database" → "Functions" for:
     - `handle_new_user`
     - `update_updated_at_column`

## Option 2: Using psql (if you have database access)

```bash
# Set your database connection details
export PGHOST=your-db-host.supabase.co
export PGPORT=5432
export PGDATABASE=postgres
export PGUSER=postgres
export PGPASSWORD=your-db-password

# Run the migration
psql -f database/schema.sql
```

## Option 3: Using Node.js Script

```bash
# Make sure your .env file has SUPABASE_SERVICE_ROLE_KEY
node database/migrate.js
```

**Note:** The Node.js script may have limitations. Option 1 (Dashboard) is the most reliable method.

## Verification Queries

After running the migration, verify it worked:

```sql
-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('user_profiles', 'user_settings', 'follows');

-- Check if functions exist
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('handle_new_user', 'update_updated_at_column');

-- Check if triggers exist
SELECT trigger_name 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';
```

## Troubleshooting

### Error: "relation already exists"
- The tables already exist. You can either:
  - Drop existing tables: `DROP TABLE IF EXISTS ...`
  - Or modify the schema to use `CREATE TABLE IF NOT EXISTS` (already included)

### Error: "permission denied"
- Make sure you're using the service role key (not the anon key)
- Or run via Supabase Dashboard with proper permissions

### Error: "function does not exist"
- Some functions might need to be created in a specific order
- Run the migration in the Supabase Dashboard which handles dependencies better

