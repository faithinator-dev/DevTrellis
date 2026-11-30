# DevTrellis — PostgreSQL Schema
_Version 1.2 — Kiroween 2026_

All tables use UUID primary keys, `created_at`/`updated_at` timestamps, and foreign-key constraints. Row Level Security is enabled on every table.

---

## 1. Schema DDL

```sql
-- ============================================================
-- Extensions
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- gen_random_uuid()

-- ============================================================
-- profiles
-- ============================================================
CREATE TABLE profiles (
  id                UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username          TEXT UNIQUE NOT NULL,
  display_name      TEXT NOT NULL DEFAULT '',
  skill_level       TEXT NOT NULL DEFAULT 'beginner'
                    CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_languages TEXT[] NOT NULL DEFAULT '{}',
  bio               TEXT NOT NULL DEFAULT '',
  avatar_url        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_username ON profiles(username);

-- ============================================================
-- learning_paths
-- ============================================================
CREATE TABLE learning_paths (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  technology  TEXT NOT NULL,         -- e.g. 'javascript', 'python', 'dart'
  difficulty  TEXT NOT NULL
              CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  objectives  TEXT[] NOT NULL DEFAULT '{}',
  order_index INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_learning_paths_technology ON learning_paths(technology);
CREATE INDEX idx_learning_paths_difficulty ON learning_paths(difficulty);

-- ============================================================
-- enrolments
-- (tracks which developer enrolled in which learning path)
-- ============================================================
CREATE TABLE enrolments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  learning_path_id UUID NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  enrolled_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, learning_path_id)
);

CREATE INDEX idx_enrolments_user_id ON enrolments(user_id);
CREATE INDEX idx_enrolments_learning_path_id ON enrolments(learning_path_id);

-- ============================================================
-- challenges
-- ============================================================
CREATE TABLE challenges (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id UUID NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT NOT NULL DEFAULT '',
  difficulty       TEXT NOT NULL
                   CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  technology       TEXT NOT NULL,
  requirements     JSONB NOT NULL DEFAULT '[]',  -- [{ text }]
  example_inputs   JSONB NOT NULL DEFAULT '[]',  -- [{ label, value }]
  expected_outputs JSONB NOT NULL DEFAULT '[]',  -- [{ label, value }]
  hints            JSONB NOT NULL DEFAULT '[]',  -- [{ text }]
  order_index      INTEGER NOT NULL DEFAULT 0,
  is_published     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_challenges_learning_path_id ON challenges(learning_path_id);
CREATE INDEX idx_challenges_difficulty ON challenges(difficulty);
CREATE INDEX idx_challenges_technology ON challenges(technology);

-- ============================================================
-- submissions
-- ============================================================
CREATE TABLE submissions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  challenge_id      UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  source_code       TEXT NOT NULL,
  language          TEXT NOT NULL,
  -- diagnostic_status: result of static analysis
  -- 'clean'          = no known error patterns matched (does NOT assert correctness)
  -- 'issues_found'   = one or more rules matched
  -- 'analysis_failed'= engine could not complete (timeout, internal error)
  diagnostic_status TEXT NOT NULL DEFAULT 'analysis_failed'
                    CHECK (diagnostic_status IN ('clean', 'issues_found', 'analysis_failed')),
  -- challenge_status: set only by explicit developer action, never auto-assigned
  -- 'needs_improvement' = default; developer has not marked complete
  -- 'completed'         = developer explicitly marked this challenge done
  challenge_status  TEXT NOT NULL DEFAULT 'needs_improvement'
                    CHECK (challenge_status IN ('needs_improvement', 'completed')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_submissions_user_id ON submissions(user_id);
CREATE INDEX idx_submissions_challenge_id ON submissions(challenge_id);
CREATE INDEX idx_submissions_diagnostic_status ON submissions(diagnostic_status);
CREATE INDEX idx_submissions_challenge_status ON submissions(challenge_status);
CREATE INDEX idx_submissions_created_at ON submissions(created_at DESC);

-- ============================================================
-- diagnostics
-- ============================================================
CREATE TABLE diagnostics (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  submission_id     UUID REFERENCES submissions(id) ON DELETE SET NULL,  -- nullable
  language          TEXT NOT NULL DEFAULT 'unknown',
  input_code        TEXT,
  input_error       TEXT,
  input_stack_trace TEXT,
  error_category    TEXT NOT NULL DEFAULT 'unknown',
  severity          TEXT NOT NULL DEFAULT 'info'
                    CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  explanation       TEXT NOT NULL DEFAULT '',
  suggested_fix     TEXT NOT NULL DEFAULT '',
  corrective_example TEXT,
  matched_rules     JSONB NOT NULL DEFAULT '[]',  -- [{ ruleId, category }]
  parsed_frames     JSONB NOT NULL DEFAULT '[]',  -- [{ file, line, fn }]
  confidence        TEXT NOT NULL DEFAULT 'rule'
                    CHECK (confidence IN ('rule', 'ai')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_diagnostics_user_id ON diagnostics(user_id);
CREATE INDEX idx_diagnostics_submission_id ON diagnostics(submission_id);
CREATE INDEX idx_diagnostics_error_category ON diagnostics(error_category);
CREATE INDEX idx_diagnostics_created_at ON diagnostics(created_at DESC);

-- ============================================================
-- code_reviews
-- ============================================================
CREATE TABLE code_reviews (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  language              TEXT NOT NULL,
  source_code           TEXT NOT NULL,
  readability_notes     JSONB NOT NULL DEFAULT '[]',   -- [{ message }]
  detected_patterns     JSONB NOT NULL DEFAULT '[]',   -- [{ pattern, description }]
  maintainability_notes JSONB NOT NULL DEFAULT '[]',   -- [{ message }]
  security_warnings     JSONB NOT NULL DEFAULT '[]',   -- [{ rule, message, severity }]
  improvement_suggestions JSONB NOT NULL DEFAULT '[]', -- [{ message }]
  confidence            TEXT NOT NULL DEFAULT 'rule'
                        CHECK (confidence IN ('rule', 'ai')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_code_reviews_user_id ON code_reviews(user_id);
CREATE INDEX idx_code_reviews_created_at ON code_reviews(created_at DESC);

-- ============================================================
-- skill_records
-- ============================================================
CREATE TABLE skill_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_name      TEXT NOT NULL,   -- e.g. 'javascript', 'async-programming'
  proficiency_score NUMERIC(5,4) NOT NULL DEFAULT 0.5000
                  CHECK (proficiency_score >= 0 AND proficiency_score <= 1),
  sample_count    INTEGER NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, skill_name)
);

CREATE INDEX idx_skill_records_user_id ON skill_records(user_id);

-- ============================================================
-- progress
-- ============================================================
CREATE TABLE progress (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  challenge_id      UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  -- mirrors challenge_status from submissions; set only by developer action
  completion_status TEXT NOT NULL DEFAULT 'needs_improvement'
                    CHECK (completion_status IN ('needs_improvement', 'completed')),
  best_submission_id UUID REFERENCES submissions(id) ON DELETE SET NULL,
  completed_at      TIMESTAMPTZ,   -- set when completion_status = 'completed'
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, challenge_id)
);

CREATE INDEX idx_progress_user_id ON progress(user_id);
CREATE INDEX idx_progress_challenge_id ON progress(challenge_id);
CREATE INDEX idx_progress_completion_status ON progress(completion_status);
```

---

## 2. Triggers

```sql
-- Auto-update updated_at on any table that has it
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all mutable tables
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_learning_paths_updated_at
  BEFORE UPDATE ON learning_paths
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_challenges_updated_at
  BEFORE UPDATE ON challenges
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON submissions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_skill_records_updated_at
  BEFORE UPDATE ON skill_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_progress_updated_at
  BEFORE UPDATE ON progress
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Auto-create profile after Supabase Auth signup
-- (alternative: handled in server-side auth hook)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, username, display_name)
  VALUES (
    NEW.id,
    SPLIT_PART(NEW.email, '@', 1) || '_' || SUBSTR(NEW.id::text, 1, 6),
    SPLIT_PART(NEW.email, '@', 1)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

---

## 3. Row Level Security Policies

```sql
-- Enable RLS on all tables
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrolments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostics     ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_reviews    ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_records   ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress        ENABLE ROW LEVEL SECURITY;
-- learning_paths and challenges are public read, no RLS restriction needed
-- (served via service role; RLS not strictly required but can restrict anon)

-- profiles: user can only read and update their own row
CREATE POLICY profiles_select ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (auth.uid() = id);

-- enrolments: user owns their own enrolments
CREATE POLICY enrolments_select ON enrolments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY enrolments_insert ON enrolments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY enrolments_delete ON enrolments FOR DELETE USING (auth.uid() = user_id);

-- submissions: user owns their own submissions
CREATE POLICY submissions_select ON submissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY submissions_insert ON submissions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- diagnostics: user owns their own diagnostics
CREATE POLICY diagnostics_select ON diagnostics FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY diagnostics_insert ON diagnostics FOR INSERT WITH CHECK (auth.uid() = user_id);

-- code_reviews: user owns their own reviews
CREATE POLICY code_reviews_select ON code_reviews FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY code_reviews_insert ON code_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

-- skill_records: user owns their own skill records
CREATE POLICY skill_records_select ON skill_records FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY skill_records_upsert ON skill_records FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY skill_records_update ON skill_records FOR UPDATE USING (auth.uid() = user_id);

-- progress: user owns their own progress
CREATE POLICY progress_select ON progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY progress_insert ON progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY progress_update ON progress FOR UPDATE USING (auth.uid() = user_id);
```

---

## 4. Entity Relationship Summary

```
auth.users (Supabase)
  │ 1:1
  ▼
profiles ──────────────────────────────────────┐
  │ 1:N                                         │
  ├── enrolments ──────► learning_paths         │
  │                           │ 1:N             │
  │                           ▼                 │
  ├── submissions ──────► challenges ◄──────────┤
  │        │                                    │
  │        ▼                                    │
  ├── diagnostics ◄─── (from submission or      │
  │                      standalone)            │
  ├── code_reviews                              │
  ├── skill_records                             │
  └── progress ────────► challenges             │
                                                │
  (all user_id columns reference profiles.id) ──┘
```

---

## 5. Migration File Order

| File | Purpose |
|------|---------|
| `001_initial_schema.sql` | All `CREATE TABLE`, `CREATE INDEX`, trigger functions |
| `002_rls_policies.sql` | `ALTER TABLE … ENABLE ROW LEVEL SECURITY` + all `CREATE POLICY` |
| `003_seed_learning_paths.sql` | Initial learning path and challenge seed data |
| `004_seed_challenges.sql` | Challenge rows linked to seeded learning paths |
