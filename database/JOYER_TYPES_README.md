# Joyer Types and Selections Tables

## Overview

This migration creates two tables to store Joyer types and their selections/options.

## Tables

### 1. `joyer_types`
Main table storing the different types of Joyers.

**Columns:**
- `id` (UUID) - Primary key
- `name` (VARCHAR(100)) - Unique name of the type
- `description` (TEXT) - Optional description
- `display_order` (INTEGER) - Order for display
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Types:**
1. Baby Joyer - Refers to infants and toddlers (0-2 years).
2. Couple
3. Family
4. Friends - Two or more Joyers who share their activities with other Joyers.
5. Ghost - Only the account owner can see the followers and following of a Ghost Joyer.
6. Nickname
7. Pet
8. Royalty & Nobility
9. Special Needs Joyer
10. Student
11. Typical Joyer - Represents the regular Joyers.

### 2. `joyer_type_selections`
Stores the selections/options available for each joyer type.

**Columns:**
- `id` (UUID) - Primary key
- `joyer_type_id` (UUID) - Foreign key to `joyer_types`
- `name` (VARCHAR(255)) - Name of the selection
- `description` (TEXT) - Optional description
- `display_order` (INTEGER) - Order for display
- `created_at` (TIMESTAMP) - Creation timestamp
- `updated_at` (TIMESTAMP) - Last update timestamp

**Unique Constraint:** `(joyer_type_id, name)` - Ensures unique selection names per type

## Data Summary

### Pet Type
- **265 selections** including:
  - Animals: Aardvark, Alligator, Bear, Cat, Dog, Elephant, etc.
  - Fish: Aquarium Fish, Barracuda, Betta Fish, Goldfish, etc.
  - Birds: Albatross, Canary, Eagle, Flamingo, etc.
  - Insects: Ant, Bee, Butterfly, Cricket, etc.
  - And many more...

### Royalty & Nobility Type
- **23 selections** including:
  - Baron, Baroness, Countess, Crown Prince, Crown Princess
  - Duchess, Duke, Earl, Emir, Emperor, King
  - Lady, Lord, Marchioness, Marquis, Prince, Princess
  - Sheikh, Sheikha, Sultan, Viscount, Viscountess
  - Other Royalty & Nobility

### Student Type
- **12 selections** including:
  - Associate's Student
  - Bachelor's Student
  - Diploma Student
  - Doctoral Student
  - Elementary School Student
  - High School Student
  - **Kindergartener** - Refers to children (5 years).
  - Master's Student
  - Middle School Student
  - Postgraduate Diploma Student
  - **Preschooler** - Refers to children (3-4 years).
  - Other Student

### Other Types
- Baby Joyer, Couple, Family, Friends, Ghost, Nickname, Special Needs Joyer, Typical Joyer
- These types don't have selections (or selections can be added later)

## How to Run Migration

1. Open **Supabase Dashboard** → **SQL Editor**
2. Copy the contents of `database/joyer-types-migration.sql`
3. Paste and run the SQL script
4. Verify the migration completed successfully

## Verification Queries

### Check if tables exist:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('joyer_types', 'joyer_type_selections');
```

### Count records:
```sql
-- Count joyer types
SELECT COUNT(*) as total_types FROM public.joyer_types;

-- Count selections by type
SELECT 
    jt.name as type_name,
    COUNT(jts.id) as selection_count
FROM public.joyer_types jt
LEFT JOIN public.joyer_type_selections jts ON jts.joyer_type_id = jt.id
GROUP BY jt.id, jt.name
ORDER BY jt.display_order;
```

### Get all Pet selections:
```sql
SELECT name, display_order
FROM public.joyer_type_selections
WHERE joyer_type_id = (SELECT id FROM public.joyer_types WHERE name = 'Pet')
ORDER BY display_order;
```

### Get all Student selections with descriptions:
```sql
SELECT name, description
FROM public.joyer_type_selections
WHERE joyer_type_id = (SELECT id FROM public.joyer_types WHERE name = 'Student')
ORDER BY display_order;
```

## Usage Examples

### Get all joyer types:
```sql
SELECT id, name, description, display_order
FROM public.joyer_types
ORDER BY display_order;
```

### Get selections for a specific type:
```sql
SELECT jts.id, jts.name, jts.description
FROM public.joyer_type_selections jts
JOIN public.joyer_types jt ON jt.id = jts.joyer_type_id
WHERE jt.name = 'Pet'
ORDER BY jts.display_order;
```

### Get all types with their selections:
```sql
SELECT 
    jt.id as type_id,
    jt.name as type_name,
    jt.description as type_description,
    jts.id as selection_id,
    jts.name as selection_name,
    jts.description as selection_description
FROM public.joyer_types jt
LEFT JOIN public.joyer_type_selections jts ON jts.joyer_type_id = jt.id
ORDER BY jt.display_order, jts.display_order;
```

## Expected Results

After running the migration, you should have:
- **11 joyer types** in `joyer_types` table
- **300 selections** in `joyer_type_selections` table:
  - 265 Pet selections
  - 23 Royalty & Nobility selections
  - 12 Student selections

## Notes

- The migration is **idempotent** (safe to run multiple times)
- Uses `ON CONFLICT DO NOTHING` to prevent duplicate inserts
- All tables have RLS enabled with public read access
- Indexes are created for better query performance
- Triggers automatically update `updated_at` timestamps

