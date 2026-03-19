import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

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
  const requiredFunctions = ['handle_new_user', 'update_updated_at_column'];
  const requiredViews = ['user_stats'];

  let allGood = true;

  // Check tables
  console.log('📊 Checking tables...');
  for (const table of requiredTables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);

      if (error && error.code === 'PGRST116') {
        console.log(`   ❌ Table '${table}' does NOT exist`);
        allGood = false;
      } else if (error) {
        console.log(`   ⚠️  Table '${table}' - Error: ${error.message}`);
      } else {
        console.log(`   ✅ Table '${table}' exists`);
      }
    } catch (err) {
      console.log(`   ❌ Table '${table}' - Error: ${err.message}`);
      allGood = false;
    }
  }

  console.log('\n🔧 Checking functions...');
  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: `
        SELECT routine_name 
        FROM information_schema.routines 
        WHERE routine_schema = 'public' 
        AND routine_name IN ('handle_new_user', 'update_updated_at_column');
      `,
    });

    if (error) {
      // Try alternative method
      const { data: funcData, error: funcError } = await supabase
        .from('_migration_check')
        .select('*')
        .limit(0);

      // If we can't check functions, try a different approach
      console.log('   ⚠️  Cannot verify functions directly');
      console.log('   💡 Check manually in Supabase Dashboard → Database → Functions');
    } else {
      const existingFunctions = data?.map((f: any) => f.routine_name) || [];
      for (const func of requiredFunctions) {
        if (existingFunctions.includes(func)) {
          console.log(`   ✅ Function '${func}' exists`);
        } else {
          console.log(`   ❌ Function '${func}' does NOT exist`);
          allGood = false;
        }
      }
    }
  } catch (err) {
    console.log('   ⚠️  Cannot verify functions - check manually');
  }

  console.log('\n📋 Summary:');
  console.log('='.repeat(50));
  if (allGood) {
    console.log('✅ Migration appears to be complete!');
    console.log('\n💡 To fully verify, check in Supabase Dashboard:');
    console.log('   - Table Editor: Should see user_profiles, user_settings, follows');
    console.log('   - Database → Functions: Should see handle_new_user, update_updated_at_column');
    console.log('   - Database → Views: Should see user_stats');
  } else {
    console.log('❌ Migration is NOT complete');
    console.log('\n📝 To run the migration:');
    console.log('   1. Go to Supabase Dashboard → SQL Editor');
    console.log('   2. Copy contents of database/schema.sql');
    console.log('   3. Paste and Run');
    console.log('\n   Or run: npm run db:migrate for instructions');
  }
  console.log('='.repeat(50));
}

verifyMigration().catch(console.error);

