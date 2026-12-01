-- Add the latest diagnostic outcome to per-user challenge progress.
-- Existing rows are backfilled as analysis_failed because no historical
-- diagnostic status can be inferred safely from completion state.
ALTER TABLE progress
  ADD COLUMN IF NOT EXISTS diagnostic_status TEXT NOT NULL DEFAULT 'analysis_failed'
  CHECK (diagnostic_status IN ('clean', 'issues_found', 'analysis_failed'));

COMMENT ON COLUMN progress.diagnostic_status IS
  'Latest static diagnostic outcome for this user and challenge; not a correctness verdict.';
