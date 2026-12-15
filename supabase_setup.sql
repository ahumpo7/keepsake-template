-- ============================================================================
-- Keepsake Scrapbook — Supabase Database & Storage Setup
-- Paste this entire script into your Supabase Project -> SQL Editor -> Run!
-- ============================================================================

-- 1. Main table storing memories, settings, recipes, bucket list & milestones
CREATE TABLE IF NOT EXISTS public.couple_memories (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security and allow public anon read/write for your private app
ALTER TABLE public.couple_memories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read/write on couple_memories" ON public.couple_memories;
CREATE POLICY "Allow public read/write on couple_memories"
  ON public.couple_memories
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Enable Realtime sync across devices
ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_memories;

-- 2. Storage bucket for uploaded photos & videos
INSERT INTO storage.buckets (id, name, public)
VALUES ('memories', 'memories', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Allow public upload to memories bucket" ON storage.objects;
CREATE POLICY "Allow public upload to memories bucket"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'memories');

DROP POLICY IF EXISTS "Allow public read from memories bucket" ON storage.objects;
CREATE POLICY "Allow public read from memories bucket"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'memories');

DROP POLICY IF EXISTS "Allow public update in memories bucket" ON storage.objects;
CREATE POLICY "Allow public update in memories bucket"
  ON storage.objects
  FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'memories');
