#!/usr/bin/env node

/**
 * Migration Verification Script
 * Checks if database tables and functions exist
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function verifyMigration() {
  console.log('🔍 Checking database migration status...\n');

  const requiredTables = ['user_profiles', 'user_settings', 'follows'];
  let tablesExist = 0;
  let tablesMissing = 0;

  // Check tables by trying to query them
  console.log('📊 Checking tables...');
  for (const table of requiredTables) {
    try {
      // Try to select from the table (limit 0 to avoid fetching data)
      const { error } = await supabase
        .from(table)
        .select('*')
        .limit(0);

      if (error) {
        // Check if table doesn't exist
        const errorMsg = error.message.toLowerCase();
        if (
          error.code === 'PGRST116' ||
          errorMsg.includes('does not exist') ||
          errorMsg.includes('could not find the table') ||
          errorMsg.includes('relation') && errorMsg.includes('does not exist')
        ) {
          console.log(`   ❌ Table '${table}' does NOT exist`);
          tablesMissing++;
        } else {
          // Other error might mean table exists but has different issue
          console.log(`   ⚠️  Table '${table}' - Error: ${error.message}`);
          tablesMissing++;
        }
      } else {
        console.log(`   ✅ Table '${table}' exists`);
        tablesExist++;
      }
    } catch (err) {
      console.log(`   ❌ Table '${table}' - Error: ${err.message}`);
      tablesMissing++;
    }
  }

  console.log('\n📋 Summary:');
  console.log('='.repeat(50));
  console.log(`   Tables found: ${tablesExist}/${requiredTables.length}`);
  console.log(`   Tables missing: ${tablesMissing}/${requiredTables.length}`);
  console.log('='.repeat(50));

  if (tablesExist === requiredTables.length) {
    console.log('\n✅ All tables exist! Migration appears to be complete.');
    console.log('\n💡 To fully verify, check in Supabase Dashboard:');
    console.log('   - Table Editor: Should see user_profiles, user_settings, follows');
    console.log('   - Database → Functions: Should see handle_new_user, update_updated_at_column');
    console.log('   - Database → Views: Should see user_stats');
  } else {
    console.log('\n❌ Migration is NOT complete. Some tables are missing.');
    console.log('\n📝 To run the migration:');
    console.log('   1. Go to Supabase Dashboard → SQL Editor');
    console.log('   2. Copy contents of database/schema.sql');
    console.log('   3. Paste and Run');
    console.log('\n   Or run: npm run db:migrate for instructions');
  }
  console.log('');
}

verifyMigration().catch((err) => {
  console.error('❌ Verification failed:', err.message);
  process.exit(1);
});

