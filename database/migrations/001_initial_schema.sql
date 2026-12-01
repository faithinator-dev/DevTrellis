-- ============================================================
-- DevTrellis — Migration 001: Initial Schema
-- ============================================================
-- Safe to re-run: uses IF NOT EXISTS throughout.
-- Run this file first against a fresh Supabase project.
--
-- Prerequisites: Supabase Auth (auth.users table) must exist.
-- Supabase projects include this by default.
-- ============================================================

-- ============================================================
-- Extensions
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";  -- uuid_generate_v4() (optional alias)

-- ============================================================
-- profiles
-- ============================================================
-- One row per authenticated user, keyed to auth.users.
-- Created automatically by the handle_new_user trigger below.

CREATE TABLE IF NOT EXISTS profiles (
  id                  UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username            TEXT        UNIQUE NOT NULL,
  display_name        TEXT        NOT NULL DEFAULT '',
  skill_level         TEXT        NOT NULL DEFAULT 'beginner'
                                  CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_languages TEXT[]      NOT NULL DEFAULT '{}',
  bio                 TEXT        NOT NULL DEFAULT '',
  avatar_url          TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_username
  ON profiles (username);

-- ============================================================
-- learning_paths
-- ============================================================
-- Admin-seeded content only. Users interact through enrolments.

CREATE TABLE IF NOT EXISTS learning_paths (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT        NOT NULL,
  description  TEXT        NOT NULL DEFAULT '',
  technology   TEXT        NOT NULL,  -- e.g. 'javascript', 'python', 'dart'
  difficulty   TEXT        NOT NULL
               CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  objectives   TEXT[]      NOT NULL DEFAULT '{}',
  order_index  INTEGER     NOT NULL DEFAULT 0,
  is_published BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_paths_technology
  ON learning_paths (technology);

CREATE INDEX IF NOT EXISTS idx_learning_paths_difficulty
  ON learning_paths (difficulty);

-- ============================================================
-- enrolments
-- ============================================================
-- Records which user is enrolled in which learning path.

CREATE TABLE IF NOT EXISTS enrolments (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID        NOT NULL REFERENCES profiles(id)       ON DELETE CASCADE,
  learning_path_id UUID        NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  enrolled_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, learning_path_id)
);

CREATE INDEX IF NOT EXISTS idx_enrolments_user_id
  ON enrolments (user_id);

CREATE INDEX IF NOT EXISTS idx_enrolments_learning_path_id
  ON enrolments (learning_path_id);

-- ============================================================
-- challenges
-- ============================================================
-- Ordered exercises within a learning path.

CREATE TABLE IF NOT EXISTS challenges (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id UUID        NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  title            TEXT        NOT NULL,
  description      TEXT        NOT NULL DEFAULT '',
  difficulty       TEXT        NOT NULL
                   CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  technology       TEXT        NOT NULL,
  requirements     JSONB       NOT NULL DEFAULT '[]',   -- [{ text }]
  example_inputs   JSONB       NOT NULL DEFAULT '[]',   -- [{ label, value }]
  expected_outputs JSONB       NOT NULL DEFAULT '[]',   -- [{ label, value }]
  hints            JSONB       NOT NULL DEFAULT '[]',   -- [{ text }]
  order_index      INTEGER     NOT NULL DEFAULT 0,
  is_published     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_challenges_learning_path_id
  ON challenges (learning_path_id);

CREATE INDEX IF NOT EXISTS idx_challenges_difficulty
  ON challenges (difficulty);

CREATE INDEX IF NOT EXISTS idx_challenges_technology
  ON challenges (technology);

-- ============================================================
-- submissions
-- ============================================================
-- User code submissions against a challenge.
-- Source code is stored as plain text — NEVER executed server-side.
--
-- diagnostic_status: set by the analysis engine
--   'clean'           – no known error patterns matched (does NOT assert correctness)
--   'issues_found'    – one or more rules matched
--   'analysis_failed' – engine did not complete (timeout / internal error)
--
-- challenge_status: set only by explicit developer action
--   'needs_improvement' – default; developer has not marked complete
--   'completed'         – developer explicitly marked this challenge done

CREATE TABLE IF NOT EXISTS submissions (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES profiles(id)   ON DELETE CASCADE,
  challenge_id      UUID        NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  source_code       TEXT        NOT NULL,
  language          TEXT        NOT NULL,
  diagnostic_status TEXT        NOT NULL DEFAULT 'analysis_failed'
                    CHECK (diagnostic_status IN ('clean', 'issues_found', 'analysis_failed')),
  challenge_status  TEXT        NOT NULL DEFAULT 'needs_improvement'
                    CHECK (challenge_status IN ('needs_improvement', 'completed')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_user_id
  ON submissions (user_id);

CREATE INDEX IF NOT EXISTS idx_submissions_challenge_id
  ON submissions (challenge_id);

CREATE INDEX IF NOT EXISTS idx_submissions_diagnostic_status
  ON submissions (diagnostic_status);

CREATE INDEX IF NOT EXISTS idx_submissions_challenge_status
  ON submissions (challenge_status);

CREATE INDEX IF NOT EXISTS idx_submissions_created_at
  ON submissions (created_at DESC);

-- ============================================================
-- diagnostics
-- ============================================================
-- Analysis results from the diagnostics engine.
-- submission_id is nullable: standalone debug requests have no submission.

CREATE TABLE IF NOT EXISTS diagnostics (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES profiles(id)  ON DELETE CASCADE,
  submission_id     UUID        REFERENCES submissions(id)         ON DELETE SET NULL,
  language          TEXT        NOT NULL DEFAULT 'unknown',
  input_code        TEXT,
  input_error       TEXT,
  input_stack_trace TEXT,
  error_category    TEXT        NOT NULL DEFAULT 'unknown',
  severity          TEXT        NOT NULL DEFAULT 'info'
                    CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  explanation       TEXT        NOT NULL DEFAULT '',
  suggested_fix     TEXT        NOT NULL DEFAULT '',
  corrective_example TEXT,
  matched_rules     JSONB       NOT NULL DEFAULT '[]',   -- [{ ruleId, category }]
  parsed_frames     JSONB       NOT NULL DEFAULT '[]',   -- [{ file, line, fn }]
  confidence        TEXT        NOT NULL DEFAULT 'rule'
                    CHECK (confidence IN ('rule', 'ai')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_diagnostics_user_id
  ON diagnostics (user_id);

CREATE INDEX IF NOT EXISTS idx_diagnostics_submission_id
  ON diagnostics (submission_id);

CREATE INDEX IF NOT EXISTS idx_diagnostics_error_category
  ON diagnostics (error_category);

CREATE INDEX IF NOT EXISTS idx_diagnostics_created_at
  ON diagnostics (created_at DESC);

-- ============================================================
-- code_reviews
-- ============================================================
-- Static code review results, separate from submission diagnostics.

CREATE TABLE IF NOT EXISTS code_reviews (
  id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  language                TEXT        NOT NULL,
  source_code             TEXT        NOT NULL,
  readability_notes       JSONB       NOT NULL DEFAULT '[]',   -- [{ message }]
  detected_patterns       JSONB       NOT NULL DEFAULT '[]',   -- [{ pattern, description }]
  maintainability_notes   JSONB       NOT NULL DEFAULT '[]',   -- [{ message }]
  security_warnings       JSONB       NOT NULL DEFAULT '[]',   -- [{ rule, message, severity }]
  improvement_suggestions JSONB       NOT NULL DEFAULT '[]',   -- [{ message }]
  confidence              TEXT        NOT NULL DEFAULT 'rule'
                          CHECK (confidence IN ('rule', 'ai')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_code_reviews_user_id
  ON code_reviews (user_id);

CREATE INDEX IF NOT EXISTS idx_code_reviews_created_at
  ON code_reviews (created_at DESC);

-- ============================================================
-- skill_records
-- ============================================================
-- Estimated skill-progress indicators per user per skill.
-- NOT a definitive measure of programming ability.
-- Updated using EMA: new_score = old_score * 0.8 + result * 0.2

CREATE TABLE IF NOT EXISTS skill_records (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_name        TEXT        NOT NULL,
  proficiency_score NUMERIC(5,4) NOT NULL DEFAULT 0.5000
                    CHECK (proficiency_score >= 0 AND proficiency_score <= 1),
  sample_count      INTEGER     NOT NULL DEFAULT 0,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_skill_records_user_id
  ON skill_records (user_id);

-- ============================================================
-- progress
-- ============================================================
-- Per-user, per-challenge progress record.
-- completion_status mirrors challenge_status from submissions.
-- Set only by developer action — never auto-assigned.

CREATE TABLE IF NOT EXISTS progress (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID        NOT NULL REFERENCES profiles(id)   ON DELETE CASCADE,
  challenge_id       UUID        NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  completion_status  TEXT        NOT NULL DEFAULT 'needs_improvement'
                     CHECK (completion_status IN ('needs_improvement', 'completed')),
  best_submission_id UUID        REFERENCES submissions(id)          ON DELETE SET NULL,
  completed_at       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, challenge_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_user_id
  ON progress (user_id);

CREATE INDEX IF NOT EXISTS idx_progress_challenge_id
  ON progress (challenge_id);

CREATE INDEX IF NOT EXISTS idx_progress_completion_status
  ON progress (completion_status);

-- ============================================================
-- Trigger: set_updated_at
-- ============================================================
-- Automatically sets updated_at = NOW() on any UPDATE.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to every table that has an updated_at column.
-- DROP IF EXISTS first so this file is safe to re-run.

DROP TRIGGER IF EXISTS trg_profiles_updated_at       ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_learning_paths_updated_at ON learning_paths;
CREATE TRIGGER trg_learning_paths_updated_at
  BEFORE UPDATE ON learning_paths
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_challenges_updated_at     ON challenges;
CREATE TRIGGER trg_challenges_updated_at
  BEFORE UPDATE ON challenges
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_submissions_updated_at    ON submissions;
CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON submissions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_skill_records_updated_at  ON skill_records;
CREATE TRIGGER trg_skill_records_updated_at
  BEFORE UPDATE ON skill_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_progress_updated_at       ON progress;
CREATE TRIGGER trg_progress_updated_at
  BEFORE UPDATE ON progress
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- Trigger: handle_new_user
-- ============================================================
-- Auto-creates a profiles row when a new user signs up via Supabase Auth.
-- Uses SECURITY DEFINER so it can write to profiles regardless of RLS.
-- ON CONFLICT (id) DO NOTHING makes it safe if the server also creates the row.

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, username, display_name)
  VALUES (
    NEW.id,
    -- username: local part of email + first 6 chars of UUID for uniqueness
    LOWER(SPLIT_PART(NEW.email, '@', 1)) || '_' || SUBSTR(NEW.id::TEXT, 1, 6),
    SPLIT_PART(NEW.email, '@', 1)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;
CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
