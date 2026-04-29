# Supabase Migration Fix

If you're getting this error when creating a birthday:
```
"insert or update on table \"birthdays\" violates foreign key constraint \"birthdays_user_id_fkey\""
```

This means your database still has the old schema with a `users` table instead of using Supabase Auth's `auth.users`.

## Quick Fix

1. **Go to Supabase Dashboard** → SQL Editor
2. **Run the migration fix script**: Copy and paste the entire contents of `supabase-migration-fix.sql`
3. **Click Run**

This will:
- ✅ Drop old `users`, `sessions`, and `birthdays` tables
- ✅ Create new `profiles` and `birthdays` tables with correct foreign keys
- ✅ Set up RLS policies correctly
- ✅ Create the profile trigger

**⚠️ Warning**: This will delete all existing birthdays and user data. If you have data you want to keep, you'll need to export it first.

## If You Have Existing Data

If you already have users and birthdays you want to keep:

1. Export your data first (Supabase Dashboard → Table Editor → Export)
2. Run the migration fix
3. Re-import or manually migrate the data using the new schema

## Verify It Works

After running the fix:
1. Register a new user in the app
2. Check Supabase → Authentication → Users (should see your user)
3. Check Supabase → Table Editor → `profiles` (should have a profile for your user)
4. Try creating a birthday in the app (should work now!)

