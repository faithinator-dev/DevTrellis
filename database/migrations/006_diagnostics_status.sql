-- Persist the engine-owned outcome for standalone and submission diagnostics.
-- Existing rows are conservatively backfilled as analysis_failed; their outcome
-- cannot be reconstructed reliably from error_category or severity alone.
ALTER TABLE diagnostics
  ADD COLUMN IF NOT EXISTS diagnostic_status TEXT NOT NULL DEFAULT 'analysis_failed'
  CHECK (diagnostic_status IN ('clean', 'issues_found', 'analysis_failed'));

COMMENT ON COLUMN diagnostics.diagnostic_status IS
  'Outcome reported by static diagnostics; clean does not prove code correctness.';

CREATE INDEX IF NOT EXISTS idx_diagnostics_user_created_at
  ON diagnostics (user_id, created_at DESC);
