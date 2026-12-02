'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const migrationPath = path.join(__dirname, '../../../database/migrations/006_diagnostics_status.sql');

test('006 diagnostics status migration exists and is non-empty', () => {
  assert.ok(fs.existsSync(migrationPath));
  assert.ok(fs.readFileSync(migrationPath, 'utf8').trim().length > 0);
});

test('diagnostics status migration adds a constrained status with conservative backfill', () => {
  const sql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(sql, /ALTER TABLE diagnostics/i);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS diagnostic_status TEXT NOT NULL DEFAULT 'analysis_failed'/i);
  assert.match(sql, /'clean', 'issues_found', 'analysis_failed'/i);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS idx_diagnostics_user_created_at/i);
});
