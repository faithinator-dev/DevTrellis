-- DevTrellis migration 010: enforce enrolment on direct lesson reads.
-- The application API also checks enrolment; this policy closes the direct
-- Supabase Data API path for authenticated clients.
DROP POLICY IF EXISTS "Published lessons are readable" ON public.learning_sections;
DROP POLICY IF EXISTS "Enrolled users read published lessons" ON public.learning_sections;
CREATE POLICY "Enrolled users read published lessons"
ON public.learning_sections
FOR SELECT
TO authenticated
USING (
  is_published = true
  AND EXISTS (
    SELECT 1
    FROM public.enrolments e
    WHERE e.learning_path_id = learning_sections.learning_path_id
      AND e.user_id = auth.uid()
  )
);
