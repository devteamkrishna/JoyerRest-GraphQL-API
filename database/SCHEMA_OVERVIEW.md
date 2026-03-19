# Database Schema Overview - Register API Data Storage

## Current Implementation

When a user registers via `POST /api/auth/register`, the data is stored in the following locations:

### 1. Supabase Auth (`auth.users` table)
**Built-in Supabase table** - Automatically created and managed by Supabase

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key, user ID |
| `email` | TEXT | User's email address |
| `encrypted_password` | TEXT | Hashed password (encrypted) |
| `email_confirmed_at` | TIMESTAMP | Email confirmation timestamp |
| `raw_user_meta_data` | JSONB | **Stores: username, mobile, country_code** |
| `created_at` | TIMESTAMP | Account creation time |
| `updated_at` | TIMESTAMP | Last update time |

**Metadata stored in `raw_user_meta_data`:**
```json
{
  "username": "johndoe",
  "mobile": "1234567890",
  "country_code": "+1"
}
```

### 2. User Profiles Table (`public.user_profiles`)
**Custom table** - Created by the database trigger when user signs up

| Column | Type | Description | Source |
|--------|------|-------------|--------|
| `id` | UUID | User ID (FK to auth.users) | From auth.users |
| `username` | VARCHAR(50) | Unique username | From metadata |
| `mobile` | VARCHAR(20) | Mobile number | From metadata |
| `country_code` | VARCHAR(10) | Country code | From metadata |
| `first_name` | VARCHAR(100) | First name | NULL initially |
| `last_name` | VARCHAR(100) | Last name | NULL initially |
| `avatar_url` | TEXT | Avatar image URL | NULL initially |
| `bio` | TEXT | User biography | NULL initially |
| `joyer_status` | VARCHAR(50) | User status | Default: 'active' |
| `role` | VARCHAR(50) | User role | Default: 'user' |
| `email_verified` | BOOLEAN | Email verified | From auth.users |
| `mobile_verified` | BOOLEAN | Mobile verified | Default: false |
| `created_at` | TIMESTAMP | Created timestamp | Auto |
| `updated_at` | TIMESTAMP | Updated timestamp | Auto |

### 3. User Settings Table (`public.user_settings`)
**Custom table** - Created automatically with default values

| Column | Type | Description | Default |
|--------|------|-------------|---------|
| `id` | UUID | Primary key | Auto-generated |
| `user_id` | UUID | User ID (FK) | From auth.users |
| `notification_email` | BOOLEAN | Email notifications | true |
| `notification_push` | BOOLEAN | Push notifications | true |
| `notification_sms` | BOOLEAN | SMS notifications | false |
| `privacy_profile_public` | BOOLEAN | Public profile | true |
| `privacy_show_email` | BOOLEAN | Show email | false |
| `privacy_show_mobile` | BOOLEAN | Show mobile | false |
| `language` | VARCHAR(10) | Language preference | 'en' |
| `timezone` | VARCHAR(50) | Timezone | 'UTC' |
| `created_at` | TIMESTAMP | Created timestamp | Auto |
| `updated_at` | TIMESTAMP | Updated timestamp | Auto |

## Registration Flow

```
1. POST /api/auth/register
   ↓
2. Validate password format and match
   ↓
3. Supabase Auth: Create user in auth.users
   - Email: stored in auth.users.email
   - Password: hashed and stored in auth.users.encrypted_password
   - Metadata: stored in auth.users.raw_user_meta_data
     {
       "username": "johndoe",
       "mobile": "1234567890",
       "country_code": "+1"
     }
   ↓
4. Database Trigger: on_auth_user_created
   - Automatically creates user_profiles record
   - Automatically creates user_settings record
   ↓
5. API updates user_profiles with mobile/country_code
   ↓
6. API returns response with user data and stats
```

## Data Access Examples

### Get User Profile
```sql
SELECT 
    up.*,
    au.email,
    us.followers_count,
    us.following_count
FROM user_profiles up
JOIN auth.users au ON au.id = up.id
LEFT JOIN user_stats us ON us.id = up.id
WHERE up.id = 'user-uuid';
```

### Get User with Mobile
```sql
SELECT 
    username,
    mobile,
    country_code,
    email
FROM user_profiles up
JOIN auth.users au ON au.id = up.id
WHERE mobile IS NOT NULL;
```

### Update Mobile Number
```sql
UPDATE user_profiles
SET 
    mobile = '+1234567890',
    country_code = '+1',
    mobile_verified = false,
    updated_at = NOW()
WHERE id = 'user-uuid';
```

## Important Notes

1. **Password**: Never stored in plain text. Supabase handles password hashing automatically.

2. **Mobile Verification**: The `mobile_verified` field should be updated when mobile verification is completed (via OTP/SMS).

3. **Email Verification**: The `email_verified` field is automatically synced with `auth.users.email_confirmed_at`.

4. **Username Uniqueness**: Enforced by UNIQUE constraint on `user_profiles.username`.

5. **Row Level Security**: All tables have RLS enabled. Users can only modify their own data.

6. **Automatic Cleanup**: If a user is deleted from `auth.users`, related records in `user_profiles` and `user_settings` are automatically deleted (CASCADE).

