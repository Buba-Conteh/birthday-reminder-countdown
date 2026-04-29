## Supabase Setup - Full Backend

This app now uses **Supabase as the complete backend** - no separate server needed! Supabase handles:
- ✅ Authentication (email/password)
- ✅ Database (PostgreSQL)
- ✅ Real-time subscriptions
- ✅ Row Level Security (RLS)

### Setup Steps

**1. Create a Supabase Project**
- Go to [supabase.com](https://supabase.com) and create a new project
- Wait for your database to be provisioned (~2 minutes)
- In the dashboard, go to **Settings → API**
- Copy your `Project URL` and `anon public` key

**2. Run the Database Migration**
- In Supabase dashboard, go to **SQL Editor**
- Click **New Query**
- Paste the entire contents of `supabase-migration.sql`
- Click **Run** (or press Cmd/Ctrl + Enter)
- This creates:
  - `profiles` table (user profile data)
  - `birthdays` table (birthday records)
  - RLS policies (security)
  - Trigger to auto-create profiles on signup

**3. Configure Environment Variables**
- Copy `supabase.env.example` to `.env` (or `.env.local`)
- Fill in your Supabase credentials:
  ```
  EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
  EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
  ```
- **Note:** You no longer need `EXPO_PUBLIC_RORK_API_BASE_URL` - the app connects directly to Supabase!

**4. Start the App**
- Run your dev command: `bun run start` or `bunx rork start ...`
- No backend server needed! The app talks directly to Supabase.

**5. Test It Out**
- Register a new account in the app
- Check Supabase dashboard → **Authentication** → Users to see your new user
- Check **Table Editor** → `profiles` to see your profile
- Add a birthday and check the `birthdays` table

### Development vs Production

**Development:**
- Just set environment variables and run `bun run start`
- Supabase handles everything (auth, database, realtime)

**Production:**
- Deploy your app (EAS Build for mobile, or web deployment)
- Set the same environment variables in your deployment platform
- That's it! No backend server to deploy or maintain.

### Features

- **Authentication**: Handled by Supabase Auth
- **Database**: PostgreSQL via Supabase
- **Real-time**: Birthdays sync automatically across devices
- **Security**: Row Level Security ensures users only see their own data
- **Scalable**: Supabase handles all infrastructure

### Enabling Real-time (Optional but Recommended)

Real-time subscriptions sync data across devices automatically. To enable:

1. In Supabase Dashboard → **Database** → **Replication**
2. Find the `birthdays` table
3. Click the toggle to enable replication
4. Changes will now sync automatically across all devices

**Note:** Real-time is optional - the app works without it, but you'll need to manually refresh to see changes from other devices.

### Troubleshooting

- **"Failed to fetch birthdays"**: Check RLS policies in Supabase → Authentication → Policies
- **"User not found"**: Make sure the profile trigger ran (check `profiles` table)
- **Auth errors**: Verify your Supabase URL and anon key are correct
- **Data not syncing**: 
  - Check if real-time replication is enabled for the `birthdays` table
  - The app will still work - it updates immediately after create/update/delete, and real-time is just for cross-device sync

