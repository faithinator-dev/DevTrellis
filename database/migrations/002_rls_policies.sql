-- ============================================================
-- DevTrellis — Migration 002: Row Level Security Policies
-- ============================================================
-- Safe to re-run: existing policies are dropped and recreated.
-- CREATE POLICY has no IF NOT EXISTS clause in PostgreSQL.
-- Run after 001_initial_schema.sql.
--
-- The server uses the service-role key, which bypasses RLS.
-- Server-side ownership is enforced using the verified req.user.id.
-- These policies provide defence in depth for user-scoped clients.
-- All policies are restricted to the authenticated database role.
-- ============================================================

-- Enable RLS on all application tables.
ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrolments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostics   ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_reviews  ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress      ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges     ENABLE ROW LEVEL SECURITY;

-- Remove prior definitions so this migration can safely be re-applied.
DROP POLICY IF EXISTS learning_paths_select ON learning_paths;
DROP POLICY IF EXISTS challenges_select ON challenges;
DROP POLICY IF EXISTS profiles_select ON profiles;
DROP POLICY IF EXISTS profiles_update ON profiles;
DROP POLICY IF EXISTS enrolments_select ON enrolments;
DROP POLICY IF EXISTS enrolments_insert ON enrolments;
DROP POLICY IF EXISTS enrolments_delete ON enrolments;
DROP POLICY IF EXISTS submissions_select ON submissions;
DROP POLICY IF EXISTS submissions_insert ON submissions;
DROP POLICY IF EXISTS diagnostics_select ON diagnostics;
DROP POLICY IF EXISTS diagnostics_insert ON diagnostics;
DROP POLICY IF EXISTS code_reviews_select ON code_reviews;
DROP POLICY IF EXISTS code_reviews_insert ON code_reviews;
DROP POLICY IF EXISTS skill_records_select ON skill_records;
DROP POLICY IF EXISTS skill_records_insert ON skill_records;
DROP POLICY IF EXISTS skill_records_update ON skill_records;
DROP POLICY IF EXISTS progress_select ON progress;
DROP POLICY IF EXISTS progress_insert ON progress;
DROP POLICY IF EXISTS progress_update ON progress;

-- Published learning content is readable by signed-in users only.
CREATE POLICY learning_paths_select
  ON learning_paths FOR SELECT TO authenticated
  USING (is_published = TRUE);

CREATE POLICY challenges_select
  ON challenges FOR SELECT TO authenticated
  USING (is_published = TRUE);

-- Profiles: users can read and update only their own profile.
CREATE POLICY profiles_select
  ON profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY profiles_update
  ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Profile INSERT is handled by the handle_new_user trigger.
-- Enrolments: users own their own enrolment records.
CREATE POLICY enrolments_select
  ON enrolments FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY enrolments_insert
  ON enrolments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY enrolments_delete
  ON enrolments FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Submissions: users can read and create only their own submissions.
CREATE POLICY submissions_select
  ON submissions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY submissions_insert
  ON submissions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Updates are performed by the trusted server using its service-role key.
-- Diagnostics: users can read and create only their own diagnostic records.
CREATE POLICY diagnostics_select
  ON diagnostics FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY diagnostics_insert
  ON diagnostics FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Code reviews: users can read and create only their own review records.
CREATE POLICY code_reviews_select
  ON code_reviews FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY code_reviews_insert
  ON code_reviews FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Skill records: users can read, create and update only their own records.
CREATE POLICY skill_records_select
  ON skill_records FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY skill_records_insert
  ON skill_records FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY skill_records_update
  ON skill_records FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Progress: users can read, create and update only their own records.
CREATE POLICY progress_select
  ON progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY progress_insert
  ON progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY progress_update
  ON progress FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
