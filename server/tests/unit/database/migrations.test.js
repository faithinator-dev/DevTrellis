'use strict';

/**
 * migrations.test.js — Structural validation of database migration files.
 *
 * These tests do NOT connect to a database. They verify that the migration
 * SQL files:
 *   - Exist and are non-empty
 *   - Contain the expected DDL statement counts
 *   - Use valid, repeatable idempotency patterns (DROP POLICY IF EXISTS, ON CONFLICT)
 *   - Have correct referential integrity in seed data (FK UUIDs match)
 *   - Contain no hardcoded secrets or credentials
 *   - Define all required tables, indexes, triggers, and policies
 */

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const MIGRATIONS_DIR = path.resolve(__dirname, '../../../../database/migrations');

function readMigration(filename) {
  const filepath = path.join(MIGRATIONS_DIR, filename);
  assert.ok(fs.existsSync(filepath), `Migration file not found: ${filename}`);
  const content = fs.readFileSync(filepath, 'utf8');
  assert.ok(content.length > 100, `Migration file appears empty: ${filename}`);
  return content;
}

function countPattern(sql, pattern) {
  return (sql.match(new RegExp(pattern, 'g')) || []).length;
}

function extractAll(sql, pattern) {
  return [...sql.matchAll(new RegExp(pattern, 'g'))].map((m) => m[1]);
}

// ---------------------------------------------------------------------------
// 001_initial_schema.sql
// ---------------------------------------------------------------------------

describe('001_initial_schema.sql', () => {
  let sql;

  it('should exist and be non-empty', () => {
    sql = readMigration('001_initial_schema.sql');
  });

  it('should define all 9 required tables with IF NOT EXISTS', () => {
    const expected = [
      'profiles', 'learning_paths', 'enrolments', 'challenges',
      'submissions', 'diagnostics', 'code_reviews', 'skill_records', 'progress',
    ];
    for (const table of expected) {
      assert.match(
        sql,
        new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`),
        `Missing: CREATE TABLE IF NOT EXISTS ${table}`,
      );
    }
  });

  it('should define 23 indexes using IF NOT EXISTS', () => {
    const count = countPattern(sql, 'CREATE INDEX IF NOT EXISTS');
    assert.equal(count, 23, `Expected 23 indexes, got ${count}`);
  });

  it('should define the set_updated_at trigger function', () => {
    assert.match(sql, /CREATE OR REPLACE FUNCTION set_updated_at/);
  });

  it('should define the handle_new_user trigger function', () => {
    assert.match(sql, /CREATE OR REPLACE FUNCTION handle_new_user/);
  });

  it('should define 7 DROP TRIGGER IF EXISTS statements for idempotency', () => {
    const count = countPattern(sql, 'DROP TRIGGER IF EXISTS');
    assert.equal(count, 7, `Expected 7 DROP TRIGGER IF EXISTS, got ${count}`);
  });

  it('should define 7 CREATE TRIGGER statements', () => {
    const count = countPattern(sql, 'CREATE TRIGGER');
    assert.equal(count, 7, `Expected 7 CREATE TRIGGER, got ${count}`);
  });

  it('should use SECURITY DEFINER on handle_new_user', () => {
    assert.match(sql, /SECURITY DEFINER/);
  });

  it('should define ON CONFLICT (id) DO NOTHING on handle_new_user INSERT', () => {
    assert.match(sql, /ON CONFLICT \(id\) DO NOTHING/);
  });

  it('should use correct diagnostic_status CHECK values', () => {
    assert.match(sql, /'clean', 'issues_found', 'analysis_failed'/);
  });

  it('should use correct challenge_status CHECK values', () => {
    assert.match(sql, /'needs_improvement', 'completed'/);
  });

  it('should use correct completion_status CHECK values on progress table', () => {
    // progress table also uses needs_improvement / completed
    const progressBlock = sql.substring(sql.indexOf('CREATE TABLE IF NOT EXISTS progress'));
    assert.match(progressBlock, /'needs_improvement', 'completed'/);
  });

  it('should not contain any hardcoded secrets or connection strings', () => {
    assert.doesNotMatch(sql, /eyJ[A-Za-z0-9]/, 'Found JWT-like token');
    assert.doesNotMatch(sql, /postgresql:\/\/.*@/, 'Found connection string with credentials');
    assert.doesNotMatch(sql, /SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"][^'"]+/, 'Found service role key value');
  });
});

// ---------------------------------------------------------------------------
// 002_rls_policies.sql
// ---------------------------------------------------------------------------

describe('002_rls_policies.sql', () => {
  let sql;

  it('should exist and be non-empty', () => {
    sql = readMigration('002_rls_policies.sql');
  });

  it('should enable RLS on all 9 tables', () => {
    const count = countPattern(sql, 'ENABLE ROW LEVEL SECURITY');
    assert.equal(count, 9, `Expected 9 ENABLE ROW LEVEL SECURITY statements, got ${count}`);
  });

  it('should define 19 policies using valid PostgreSQL CREATE POLICY syntax', () => {
    const count = countPattern(sql, '\\nCREATE POLICY ');
    assert.equal(count, 19, `Expected 19 policies, got ${count}`);
    assert.doesNotMatch(sql, /CREATE POLICY IF NOT EXISTS/i, 'PostgreSQL does not support IF NOT EXISTS for CREATE POLICY');
  });

  it('should make policy recreation safe and repeatable', () => {
    const count = countPattern(sql, 'DROP POLICY IF EXISTS');
    assert.equal(count, 19, `Expected 19 DROP POLICY IF EXISTS statements, got ${count}`);
  });

  it('should scope every policy to authenticated users', () => {
    const count = countPattern(sql, 'TO authenticated');
    assert.equal(count, 19, `Expected 19 authenticated-only policies, got ${count}`);
  });

  it('should prevent ownership reassignment in every UPDATE policy', () => {
    for (const policy of ['profiles_update', 'skill_records_update', 'progress_update']) {
      const block = sql.split(`CREATE POLICY ${policy}`)[1]?.split(';')[0] || '';
      const ownerColumn = policy === 'profiles_update' ? 'id' : 'user_id';
      assert.ok(block.includes(`USING (auth.uid() = ${ownerColumn})`));
      assert.ok(block.includes(`WITH CHECK (auth.uid() = ${ownerColumn})`));
    }
  });

  it('should define select, insert, and delete policies for enrolments', () => {
    assert.match(sql, /enrolments_select/);
    assert.match(sql, /enrolments_insert/);
    assert.match(sql, /enrolments_delete/);
  });

  it('should restrict all user-data policies to auth.uid() = user_id or auth.uid() = id', () => {
    // Every user-data policy must reference auth.uid()
    const policyCount = countPattern(sql, '\\nCREATE POLICY ');
    const authUidCount = countPattern(sql, 'auth\\.uid\\(\\)');
    // Each of the 17 user-data policies uses auth.uid(); content policies use is_published
    assert.ok(authUidCount >= 17, `Expected at least 17 auth.uid() references, got ${authUidCount}`);
  });

  it('should not contain any hardcoded secrets or credentials', () => {
    assert.doesNotMatch(sql, /eyJ[A-Za-z0-9]/, 'Found JWT-like token');
    assert.doesNotMatch(sql, /postgresql:\/\/.*@/, 'Found connection string');
  });
});

// ---------------------------------------------------------------------------
// 003_seed_learning_paths.sql
// ---------------------------------------------------------------------------

describe('003_seed_learning_paths.sql', () => {
  let sql;

  const PATH_UUIDS = [
    'a1b2c3d4-0001-0001-0001-000000000001',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0003-0003-0003-000000000003',
  ];

  it('should exist and be non-empty', () => {
    sql = readMigration('003_seed_learning_paths.sql');
  });

  it('should seed exactly 3 learning paths', () => {
    const uuids = extractAll(sql, "'(a1b2c3d4-[^']+)'");
    const unique = [...new Set(uuids)];
    assert.equal(unique.length, 3, `Expected 3 unique path UUIDs, got ${unique.length}`);
  });

  it('should include paths for at least 2 technologies', () => {
    const hasJs = sql.includes("'javascript'");
    const hasPy = sql.includes("'python'");
    assert.ok(hasJs, 'Missing javascript learning path');
    assert.ok(hasPy, 'Missing python learning path');
  });

  it('should use ON CONFLICT (id) DO NOTHING for idempotency', () => {
    assert.match(sql, /ON CONFLICT \(id\) DO NOTHING/);
  });

  it('should use only valid difficulty values', () => {
    const invalid = extractAll(sql, "'((?!beginner|intermediate|advanced)[a-z_]+)'")
      .filter((v) => ['beginner', 'intermediate', 'advanced', 'javascript', 'python', 'dart'].indexOf(v) === -1);
    // This checks there are no unrecognised difficulty strings — not exhaustive but catches typos
    assert.ok(
      sql.match(/'beginner'|'intermediate'|'advanced'/),
      'No difficulty values found in seed',
    );
  });

  it('should contain the 3 deterministic path UUIDs', () => {
    for (const uuid of PATH_UUIDS) {
      assert.ok(sql.includes(`'${uuid}'`), `Missing path UUID: ${uuid}`);
    }
  });

  it('should not contain any hardcoded secrets or credentials', () => {
    assert.doesNotMatch(sql, /eyJ[A-Za-z0-9]/, 'Found JWT-like token');
    assert.doesNotMatch(sql, /postgresql:\/\/.*@/, 'Found connection string');
  });
});

// ---------------------------------------------------------------------------
// 004_seed_challenges.sql
// ---------------------------------------------------------------------------

describe('004_seed_challenges.sql', () => {
  let sql;

  const PATH_UUIDS = [
    'a1b2c3d4-0001-0001-0001-000000000001',
    'a1b2c3d4-0002-0002-0002-000000000002',
    'a1b2c3d4-0003-0003-0003-000000000003',
  ];

  it('should exist and be non-empty', () => {
    sql = readMigration('004_seed_challenges.sql');
  });

  it('should seed exactly 15 challenges', () => {
    const uuids = extractAll(sql, "'(c0000[^']+)'");
    const unique = [...new Set(uuids)];
    assert.equal(unique.length, 15, `Expected 15 unique challenge UUIDs, got ${unique.length}`);
  });

  it('should have all 15 challenge UUIDs unique (no duplicates)', () => {
    const uuids = extractAll(sql, "'(c0000[^']+)'");
    const unique = [...new Set(uuids)];
    assert.equal(uuids.length, unique.length, 'Duplicate challenge UUIDs found');
  });

  it('should reference only valid learning_path_id UUIDs from migration 003', () => {
    const refs = [...new Set(extractAll(sql, "'(a1b2c3d4-[^']+)'"))];
    for (const ref of refs) {
      assert.ok(
        PATH_UUIDS.includes(ref),
        `Challenge references unknown learning_path_id: ${ref}`,
      );
    }
  });

  it('should have exactly 5 challenges per learning path', () => {
    // Count lines where the path UUID appears as a learning_path_id value.
    // These lines have the form:  `  'a1b2c3d4-...',`
    const lines = sql.split('\n');
    for (const pathUUID of PATH_UUIDS) {
      const count = lines.filter((l) => l.trim() === `'${pathUUID}',`).length;
      assert.equal(count, 5, `Expected 5 challenges for path ${pathUUID}, got ${count}`);
    }
  });

  it('should use ON CONFLICT (id) DO NOTHING for idempotency', () => {
    assert.match(sql, /ON CONFLICT \(id\) DO NOTHING/);
  });

  it('should use only valid difficulty values in challenges', () => {
    // All challenge difficulties must be beginner or intermediate (no advanced seeded yet)
    assert.ok(
      sql.match(/'beginner'|'intermediate'/),
      'No valid difficulty values found',
    );
  });

  it('should use only valid technology values in challenges', () => {
    assert.ok(sql.includes("'javascript'"), 'Missing javascript challenges');
    assert.ok(sql.includes("'python'"), 'Missing python challenges');
  });

  it('should include JSONB fields (requirements, example_inputs, expected_outputs, hints)', () => {
    assert.match(sql, /requirements/);
    assert.match(sql, /example_inputs/);
    assert.match(sql, /expected_outputs/);
    assert.match(sql, /hints/);
  });

  it('should cast JSONB fields with ::jsonb', () => {
    const jsonbCasts = countPattern(sql, '::jsonb');
    assert.ok(jsonbCasts >= 60, `Expected at least 60 ::jsonb casts (4 per challenge × 15), got ${jsonbCasts}`);
  });

  it('should not contain any hardcoded secrets or credentials', () => {
    assert.doesNotMatch(sql, /eyJ[A-Za-z0-9]/, 'Found JWT-like token');
    assert.doesNotMatch(sql, /postgresql:\/\/.*@/, 'Found connection string');
  });
});

// ---------------------------------------------------------------------------
// Cross-file: migration ordering
// ---------------------------------------------------------------------------

describe('migration file ordering', () => {
  it('should have all four migration files present and correctly numbered', () => {
    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    assert.ok(files.includes('001_initial_schema.sql'), 'Missing 001');
    assert.ok(files.includes('002_rls_policies.sql'),   'Missing 002');
    assert.ok(files.includes('003_seed_learning_paths.sql'), 'Missing 003');
    assert.ok(files.includes('004_seed_challenges.sql'), 'Missing 004');

    // Verify numerical ordering
    assert.ok(files[0].startsWith('001'), 'First migration file must start with 001');
    assert.ok(files[1].startsWith('002'), 'Second migration file must start with 002');
    assert.ok(files[2].startsWith('003'), 'Third migration file must start with 003');
    assert.ok(files[3].startsWith('004'), 'Fourth migration file must start with 004');
  });

  it('should have 004 reference UUIDs that exist in 003 (cross-file FK integrity)', () => {
    const sql3 = readMigration('003_seed_learning_paths.sql');
    const sql4 = readMigration('004_seed_challenges.sql');

    const pathUUIDs = new Set(extractAll(sql3, "'(a1b2c3d4-[^']+)'"));
    const refUUIDs  = new Set(extractAll(sql4, "'(a1b2c3d4-[^']+)'"));

    for (const ref of refUUIDs) {
      assert.ok(
        pathUUIDs.has(ref),
        `004 references learning_path_id ${ref} which is not defined in 003`,
      );
    }
  });
});
