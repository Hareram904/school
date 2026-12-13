-- ============================================================================
-- Supabase Post-Migration Setup SQL
-- Run after `prisma db push` or `prisma migrate deploy`
-- ============================================================================

-- 1. Enforce strictly ONE Active/Running Academic Year at database level
CREATE UNIQUE INDEX IF NOT EXISTS "AcademicYear_single_active_idx"
ON "AcademicYear" ("status")
WHERE "status" = 'ACTIVE';

-- 2. Create Supabase Storage Buckets for School, Student, and Teacher media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('school-assets', 'school-assets', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('student-documents', 'student-documents', false, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('teacher-documents', 'teacher-documents', false, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 3. Basic Storage Policies (Backend uses service_role key for signed URLs & validation;
--    public read for school-assets logo/signature so login/header can render cleanly)
DROP POLICY IF EXISTS "Public read school assets" ON storage.objects;
CREATE POLICY "Public read school assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'school-assets');
