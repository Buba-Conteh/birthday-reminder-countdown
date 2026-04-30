-- Add premium status support to existing profiles table
-- Run this in your Supabase SQL editor to add the new column only.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_premium BOOLEAN NOT NULL DEFAULT FALSE;
