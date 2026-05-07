-- Birthday Reminder App - Supabase Migration
-- Run this SQL in your Supabase SQL Editor
-- This uses Supabase Auth (auth.users) instead of custom auth
-- 
-- ⚠️ IMPORTANT: If you already ran the old migration that created a "users" table,
-- use supabase-migration-fix.sql instead to clean up and recreate tables correctly.

-- Drop old tables if they exist (from previous migration)
DROP TABLE IF EXISTS birthdays CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create profiles table to store user profile data
-- Links to auth.users via user_id (which matches auth.users.id)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  policy_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT FALSE;

-- Create birthdays table
-- user_id references auth.users.id (Supabase Auth user ID)
CREATE TABLE IF NOT EXISTS birthdays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  relationship TEXT NOT NULL,
  custom_relationship TEXT,
  photo_uri TEXT,
  notes TEXT,
  reminders JSONB DEFAULT '[]'::jsonb,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Phase 1: wish tracking
ALTER TABLE birthdays
  ADD COLUMN IF NOT EXISTS wished_at TIMESTAMPTZ DEFAULT NULL;

-- Phase 2: year-unknown birthday support
ALTER TABLE birthdays
  ADD COLUMN IF NOT EXISTS year_unknown BOOLEAN NOT NULL DEFAULT FALSE;

-- Phase 3: saved gift ideas per birthday
ALTER TABLE birthdays
  ADD COLUMN IF NOT EXISTS saved_gifts JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_birthdays_user_id ON birthdays(user_id);
CREATE INDEX IF NOT EXISTS idx_birthdays_created_at ON birthdays(created_at);

-- Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE birthdays ENABLE ROW LEVEL SECURITY;

-- Drop existing trigger and function if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', 'User')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile when user signs up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can read own birthdays" ON birthdays;
DROP POLICY IF EXISTS "Users can insert own birthdays" ON birthdays;
DROP POLICY IF EXISTS "Users can update own birthdays" ON birthdays;
DROP POLICY IF EXISTS "Users can delete own birthdays" ON birthdays;

-- RLS Policies for profiles table
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id AND deleted_at IS NULL);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id AND deleted_at IS NULL);

-- RLS Policies for birthdays table
CREATE POLICY "Users can read own birthdays" ON birthdays
  FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can insert own birthdays" ON birthdays
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own birthdays" ON birthdays
  FOR UPDATE USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can delete own birthdays" ON birthdays
  FOR DELETE USING (auth.uid() = user_id AND deleted_at IS NULL);
