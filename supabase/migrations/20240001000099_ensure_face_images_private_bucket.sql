-- ==============================================================================
-- Migration 099: Ensure Private 'face-images' Storage Bucket & Owner RLS
-- Idempotent & safe for both restored projects and fresh Supabase installs.
-- Aligned with Invariant 16 (Support/Staff isolation) & Invariant 20 (UU PDP).
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'face-images',
  'face-images',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users can view own face images'
  ) THEN
    CREATE POLICY "Users can view own face images"
      ON storage.objects
      FOR SELECT TO authenticated
      USING (bucket_id = 'face-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users can upload own face images'
  ) THEN
    CREATE POLICY "Users can upload own face images"
      ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'face-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users can update own face images'
  ) THEN
    CREATE POLICY "Users can update own face images"
      ON storage.objects
      FOR UPDATE TO authenticated
      USING (bucket_id = 'face-images' AND (storage.foldername(name))[1] = auth.uid()::text)
      WITH CHECK (bucket_id = 'face-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users can delete own face images'
  ) THEN
    CREATE POLICY "Users can delete own face images"
      ON storage.objects
      FOR DELETE TO authenticated
      USING (bucket_id = 'face-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
END $$;
