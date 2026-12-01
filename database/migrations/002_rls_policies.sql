-- ============================================================
-- DevTrellis — Migration 002: Row Level Security Policies
-- ============================================================
-- Safe to re-run: uses IF NOT EXISTS on policies.
-- Run after 001_initial_schema.sql.
--
-- Purpose: Restrict direct database access so that each user
-- can only read and write their own rows.
--
-- The server uses the service-role key which bypasses RLS.
-- These policies are a defence-in-depth backstop for:
--   - Direct database connections
--   - Supabase client-side queries (anon / user-scoped key)
--   - Any future client SDK usage
--
-- Server-side ownership is enforced by filtering every query
-- with user_id = req.user.id (from the verified JWT).
-- RLS policies mirror that check at the database layer.
-- ============================================================

-- ============================================================
-- Enable RLS on all user-data tables
-- ============================================================

ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrolments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostics   ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_reviews  ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress      ENABLE ROW LEVEL SECURITY;

-- learning_paths and challenges are read-only public content (seeded by admin).
-- No user-specific data; RLS is not strictly required, but we enable it and
-- allow all authenticated users to read, to prevent unauthenticated access
-- via direct DB connections.

ALTER TABLE learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges     ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- learning_paths — public read for authenticated users
-- ============================================================

CREATE POLICY IF NOT EXISTS learning_paths_select
  ON learning_paths FOR SELECT
  USING (is_published = TRUE);

-- ============================================================
-- challenges — public read for authenticated users
-- ============================================================

CREATE POLICY IF NOT EXISTS challenges_select
  ON challenges FOR SELECT
  USING (is_published = TRUE);

-- ============================================================
-- profiles — each user reads and updates only their own row
-- ============================================================

CREATE POLICY IF NOT EXISTS profiles_select
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY IF NOT EXISTS profiles_update
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- profiles INSERT is handled by the handle_new_user trigger
-- (SECURITY DEFINER function) — no INSERT policy needed for users.

-- ============================================================
-- enrolments — user owns their own enrolments
-- ============================================================

CREATE POLICY IF NOT EXISTS enrolments_select
  ON enrolments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS enrolments_insert
  ON enrolments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS enrolments_delete
  ON enrolments FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================
-- submissions — user owns their own submissions
-- ============================================================

CREATE POLICY IF NOT EXISTS submissions_select
  ON submissions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS submissions_insert
  ON submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Updates (e.g. marking a challenge complete) are routed through
-- the server with service-role key; no direct user UPDATE policy needed.

-- ============================================================
-- diagnostics — user owns their own diagnostics
-- ============================================================

CREATE POLICY IF NOT EXISTS diagnostics_select
  ON diagnostics FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS diagnostics_insert
  ON diagnostics FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- code_reviews — user owns their own reviews
-- ============================================================

CREATE POLICY IF NOT EXISTS code_reviews_select
  ON code_reviews FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS code_reviews_insert
  ON code_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- skill_records — user owns their own skill records
-- ============================================================

CREATE POLICY IF NOT EXISTS skill_records_select
  ON skill_records FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT is performed by the server (service-role) after analysis.
-- A user-scoped INSERT policy is included for completeness.
CREATE POLICY IF NOT EXISTS skill_records_insert
  ON skill_records FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS skill_records_update
  ON skill_records FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================
-- progress — user owns their own progress records
-- ============================================================

CREATE POLICY IF NOT EXISTS progress_select
  ON progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS progress_insert
  ON progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS progress_update
  ON progress FOR UPDATE
  USING (auth.uid() = user_id);
