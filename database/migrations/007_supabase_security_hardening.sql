-- DevTrellis migration 007: harden trigger functions and optimize RLS predicates.

-- Trigger functions are not RPC endpoints. Remove default PUBLIC execution
-- privileges while preserving invocation through their attached triggers.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    pg_catalog.lower(pg_catalog.split_part(NEW.email, '@', 1))
      || '_' || pg_catalog.substr(NEW.id::TEXT, 1, 6),
    pg_catalog.split_part(NEW.email, '@', 1)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.set_updated_at() SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Evaluate auth.uid() once per statement rather than once per candidate row.
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS profiles_update ON public.profiles;
CREATE POLICY profiles_update ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS enrolments_select ON public.enrolments;
CREATE POLICY enrolments_select ON public.enrolments
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS enrolments_insert ON public.enrolments;
CREATE POLICY enrolments_insert ON public.enrolments
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS enrolments_delete ON public.enrolments;
CREATE POLICY enrolments_delete ON public.enrolments
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS submissions_select ON public.submissions;
CREATE POLICY submissions_select ON public.submissions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS submissions_insert ON public.submissions;
CREATE POLICY submissions_insert ON public.submissions
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS diagnostics_select ON public.diagnostics;
CREATE POLICY diagnostics_select ON public.diagnostics
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS diagnostics_insert ON public.diagnostics;
CREATE POLICY diagnostics_insert ON public.diagnostics
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS code_reviews_select ON public.code_reviews;
CREATE POLICY code_reviews_select ON public.code_reviews
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS code_reviews_insert ON public.code_reviews;
CREATE POLICY code_reviews_insert ON public.code_reviews
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS skill_records_select ON public.skill_records;
CREATE POLICY skill_records_select ON public.skill_records
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS skill_records_insert ON public.skill_records;
CREATE POLICY skill_records_insert ON public.skill_records
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS skill_records_update ON public.skill_records;
CREATE POLICY skill_records_update ON public.skill_records
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS progress_select ON public.progress;
CREATE POLICY progress_select ON public.progress
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS progress_insert ON public.progress;
CREATE POLICY progress_insert ON public.progress
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS progress_update ON public.progress;
CREATE POLICY progress_update ON public.progress
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
