# Database Schema Documentation

## Overview

This directory contains the database schema for the Joyer API. The schema is designed for Supabase (PostgreSQL) and includes tables for user profiles, settings, and social features.

## Tables

### 1. `user_profiles`
Stores additional user information beyond Supabase's built-in `auth.users` table.

**Columns:**
- `id` (UUID, PK) - References `auth.users(id)`
- `username` (VARCHAR(50), UNIQUE, NOT NULL) - User's unique username
- `mobile` (VARCHAR(20)) - Mobile phone number
- `country_code` (VARCHAR(10)) - Country code for mobile
- `first_name` (VARCHAR(100)) - User's first name
- `last_name` (VARCHAR(100)) - User's last name
- `avatar_url` (TEXT) - URL to user's avatar image
- `bio` (TEXT) - User's biography
- `joyer_status` (VARCHAR(50)) - User status (default: 'active')
- `role` (VARCHAR(50)) - User role (default: 'user')
- `email_verified` (BOOLEAN) - Email verification status
- `mobile_verified` (BOOLEAN) - Mobile verification status
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Indexes:**
- `username` - For fast username lookups
- `mobile` - For mobile number lookups
- `email_verified` - For filtering verified users

### 2. `user_settings`
Stores user preferences and settings.

**Columns:**
- `id` (UUID, PK) - Primary key
- `user_id` (UUID, FK) - References `user_profiles(id)`
- `notification_email` (BOOLEAN) - Email notifications enabled
- `notification_push` (BOOLEAN) - Push notifications enabled
- `notification_sms` (BOOLEAN) - SMS notifications enabled
- `privacy_profile_public` (BOOLEAN) - Profile visibility
- `privacy_show_email` (BOOLEAN) - Show email in profile
- `privacy_show_mobile` (BOOLEAN) - Show mobile in profile
- `language` (VARCHAR(10)) - User's preferred language
- `timezone` (VARCHAR(50)) - User's timezone
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

### 3. `follows`
Stores follower/following relationships between users.

**Columns:**
- `id` (UUID, PK) - Primary key
- `follower_id` (UUID, FK) - User who is following
- `following_id` (UUID, FK) - User being followed
- `status` (VARCHAR(20)) - Relationship status: 'pending', 'accepted', 'rejected', 'blocked'
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Constraints:**
- Users cannot follow themselves
- Unique constraint on (follower_id, following_id)

**Indexes:**
- `follower_id` - For finding who a user follows
- `following_id` - For finding a user's followers
- `status` - For filtering by relationship status

## Views

### `user_stats`
Provides follower and following counts for each user.

**Columns:**
- `id` - User ID
- `username` - Username
- `followers_count` - Number of accepted followers
- `following_count` - Number of accepted following

## Functions & Triggers

### `handle_new_user()`
Automatically creates a user profile and default settings when a new user is created in `auth.users`.

### `update_updated_at_column()`
Automatically updates the `updated_at` timestamp on record updates.

## Row Level Security (RLS)

All tables have RLS enabled with the following policies:

- **user_profiles**: Users can view all profiles, but only update their own
- **user_settings**: Users can only view and update their own settings
- **follows**: Users can view and manage their own follow relationships

## Installation

### Option 1: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste the contents of `schema.sql`
4. Run the SQL script

### Option 2: Using Supabase CLI

```bash
supabase db reset
supabase db push
```

### Option 3: Using psql

```bash
psql -h your-db-host -U postgres -d postgres -f database/schema.sql
```

## Data Flow

1. User registers via `/api/auth/register`
2. Supabase Auth creates user in `auth.users`
3. Trigger `on_auth_user_created` fires
4. Function `handle_new_user()` creates:
   - Entry in `user_profiles` with username, mobile, country_code from metadata
   - Entry in `user_settings` with default values
5. API returns user data with stats (initially 0 followers/following)

## Example Queries

### Get user profile with stats
```sql
SELECT 
    up.*,
    us.followers_count,
    us.following_count
FROM user_profiles up
LEFT JOIN user_stats us ON us.id = up.id
WHERE up.id = 'user-uuid-here';
```

### Get user's followers
```sql
SELECT 
    f.*,
    up.username,
    up.avatar_url
FROM follows f
JOIN user_profiles up ON up.id = f.follower_id
WHERE f.following_id = 'user-uuid-here'
AND f.status = 'accepted';
```

### Update user profile
```sql
UPDATE user_profiles
SET 
    mobile = '+1234567890',
    country_code = '+1',
    first_name = 'John',
    last_name = 'Doe'
WHERE id = 'user-uuid-here';
```

