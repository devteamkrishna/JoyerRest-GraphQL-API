#!/bin/bash

# Database Migration Script for Supabase
# This script provides instructions and helps verify the migration

echo "=========================================="
echo "  Joyer API - Database Migration"
echo "=========================================="
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found"
    echo "Please create .env file with your Supabase credentials"
    exit 1
fi

# Load .env file
export $(cat .env | grep -v '^#' | xargs)

# Check if Supabase credentials are set
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Error: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set in .env"
    exit 1
fi

echo "✅ Supabase credentials found"
echo ""
echo "📋 Migration Instructions:"
echo ""
echo "Since Supabase CLI is not installed, please run the migration manually:"
echo ""
echo "1. Go to your Supabase Dashboard:"
echo "   https://app.supabase.com"
echo ""
echo "2. Select your project"
echo ""
echo "3. Navigate to: SQL Editor → New query"
echo ""
echo "4. Copy the contents of: database/schema.sql"
echo ""
echo "5. Paste into the SQL Editor and click 'Run'"
echo ""
echo "6. Verify tables were created:"
echo "   - Go to Table Editor"
echo "   - You should see: user_profiles, user_settings, follows"
echo ""
echo "=========================================="
echo ""
echo "📄 Schema file location:"
echo "   $(pwd)/database/schema.sql"
echo ""
echo "Would you like to view the schema file? (y/n)"
read -r response
if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    echo ""
    echo "--- Schema SQL (first 50 lines) ---"
    head -n 50 database/schema.sql
    echo ""
    echo "... (truncated, see full file: database/schema.sql)"
fi

