-- 1. Grant Admins full control over the Courses table
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage courses" ON public.courses;
CREATE POLICY "Admins can manage courses" ON public.courses 
FOR ALL TO authenticated 
USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- 2. Grant Admins the power to delete PDF files from Storage
DROP POLICY IF EXISTS "Admins can delete documents" ON storage.objects;
CREATE POLICY "Admins can delete documents" ON storage.objects 
FOR DELETE TO authenticated 
USING (bucket_id = 'vprepare-uploads' AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');