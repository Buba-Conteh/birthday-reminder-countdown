-- App reviews feature migration
-- Run this SQL in your Supabase SQL Editor after the base migration

-- Create table when missing (fresh installs)
CREATE TABLE IF NOT EXISTS app_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback_text TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Backward-compatible upgrades for partially existing tables
ALTER TABLE app_reviews ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid();
ALTER TABLE app_reviews ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE app_reviews ADD COLUMN IF NOT EXISTS rating SMALLINT;
ALTER TABLE app_reviews ADD COLUMN IF NOT EXISTS feedback_text TEXT;
ALTER TABLE app_reviews ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'app_reviews_pkey'
      AND conrelid = 'public.app_reviews'::regclass
  ) THEN
    ALTER TABLE app_reviews ADD CONSTRAINT app_reviews_pkey PRIMARY KEY (id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'app_reviews_user_id_fkey'
      AND conrelid = 'public.app_reviews'::regclass
  ) THEN
    ALTER TABLE app_reviews
      ADD CONSTRAINT app_reviews_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'app_reviews_rating_check'
      AND conrelid = 'public.app_reviews'::regclass
  ) THEN
    ALTER TABLE app_reviews
      ADD CONSTRAINT app_reviews_rating_check CHECK (rating >= 1 AND rating <= 5);
  END IF;
END $$;

ALTER TABLE app_reviews ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE app_reviews ALTER COLUMN rating SET NOT NULL;
ALTER TABLE app_reviews ALTER COLUMN created_at SET DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_app_reviews_user_id ON app_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_app_reviews_created_at ON app_reviews(created_at);

ALTER TABLE app_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert own app reviews" ON app_reviews;
DROP POLICY IF EXISTS "Users can read own app reviews" ON app_reviews;

CREATE POLICY "Users can insert own app reviews" ON app_reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own app reviews" ON app_reviews
  FOR SELECT USING (auth.uid() = user_id);
