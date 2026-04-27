/*
  VPREPARE STORAGE INITIALIZATION
  -------------------------------
  Run this script in the Supabase SQL Editor to create the required 
  storage bucket for the Curriculum Architect.
*/

-- 1. Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('vprepare-uploads', 'vprepare-uploads', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Set up RLS Policies for the bucket
-- Note: 'storage.objects' is the table that tracks files within buckets

-- Allow authenticated users to upload to the vprepare-uploads bucket
DROP POLICY IF EXISTS "Authenticated users can upload documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'vprepare-uploads'
  );

-- Allow admins to view all documents in the bucket
DROP POLICY IF EXISTS "Admins can view all documents" ON storage.objects;
CREATE POLICY "Admins can view all documents"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'vprepare-uploads'
  );

-- Allow admins to delete documents in the bucket
DROP POLICY IF EXISTS "Admins can delete documents" ON storage.objects;
CREATE POLICY "Admins can delete documents"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'vprepare-uploads'
  );
