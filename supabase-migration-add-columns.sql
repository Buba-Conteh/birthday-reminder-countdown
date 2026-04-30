-- Add missing columns and update RLS for existing tables
-- Use this when the database already exists and you only need the new fields and policies.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS policy_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE public.birthdays
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Update row level security policies to ignore soft-deleted rows
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id AND deleted_at IS NULL);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Users can read own birthdays" ON public.birthdays;
DROP POLICY IF EXISTS "Users can insert own birthdays" ON public.birthdays;
DROP POLICY IF EXISTS "Users can update own birthdays" ON public.birthdays;
DROP POLICY IF EXISTS "Users can delete own birthdays" ON public.birthdays;

CREATE POLICY "Users can read own birthdays" ON public.birthdays
  FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can insert own birthdays" ON public.birthdays
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own birthdays" ON public.birthdays
  FOR UPDATE USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can delete own birthdays" ON public.birthdays
  FOR DELETE USING (auth.uid() = user_id AND deleted_at IS NULL);
