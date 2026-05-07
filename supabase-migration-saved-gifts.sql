-- Phase 3: saved gift ideas per birthday
-- Run this if you already have the birthdays table from a previous migration.
ALTER TABLE birthdays
  ADD COLUMN IF NOT EXISTS saved_gifts JSONB NOT NULL DEFAULT '[]'::jsonb;
