#!/usr/bin/env node

/**
 * Database Migration Script
 * 
 * This script runs the database schema migration using Supabase client.
 * 
 * Usage:
 *   node database/migrate.js
 * 
 * Or set environment variables:
 *   SUPABASE_URL=your_url SUPABASE_SERVICE_ROLE_KEY=your_key node database/migrate.js
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
  console.error('\nPlease ensure your .env file contains:');
  console.error('  SUPABASE_URL=your_supabase_url');
  console.error('  SUPABASE_SERVICE_ROLE_KEY=your_service_role_key');
  process.exit(1);
}

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function runMigration() {
  console.log('🚀 Starting database migration...\n');

  try {
    // Read the schema SQL file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

    console.log('📄 Reading schema file...');
    console.log(`   File: ${schemaPath}\n`);

    // Split SQL into individual statements
    // Remove comments and empty lines, then split by semicolons
    const statements = schemaSQL
      .split(';')
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📊 Found ${statements.length} SQL statements to execute\n`);

    // Execute each statement
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      // Skip empty statements
      if (!statement || statement.length < 10) continue;

      try {
        console.log(`⏳ Executing statement ${i + 1}/${statements.length}...`);
        
        // Use RPC or direct query
        const { error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          // Try direct query if RPC doesn't work
          const { error: queryError } = await supabase
            .from('_migration_temp')
            .select('*')
            .limit(0);
          
          // If that also fails, try executing via REST API
          const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': SUPABASE_SERVICE_ROLE_KEY,
              'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({ sql: statement }),
          });

          if (!response.ok) {
            // Fallback: Use psql or direct connection
            console.log(`   ⚠️  Statement ${i + 1} requires manual execution`);
            console.log(`   💡 Consider running this via Supabase Dashboard SQL Editor`);
            errorCount++;
            continue;
          }
        }

        successCount++;
        console.log(`   ✅ Statement ${i + 1} executed successfully\n`);
      } catch (err) {
        errorCount++;
        console.error(`   ❌ Error executing statement ${i + 1}:`, err.message);
        console.log(`   📝 Statement: ${statement.substring(0, 100)}...\n`);
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log('📊 Migration Summary:');
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log('='.repeat(50) + '\n');

    if (errorCount > 0) {
      console.log('⚠️  Some statements failed. Please review the errors above.');
      console.log('💡 You can also run the migration manually via Supabase Dashboard:\n');
      console.log('   1. Go to your Supabase project dashboard');
      console.log('   2. Navigate to SQL Editor');
      console.log('   3. Copy and paste the contents of database/schema.sql');
      console.log('   4. Run the SQL script\n');
      process.exit(1);
    } else {
      console.log('🎉 Migration completed successfully!\n');
    }
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('\n💡 Alternative: Run the migration via Supabase Dashboard SQL Editor');
    process.exit(1);
  }
}

// Run migration
runMigration();

