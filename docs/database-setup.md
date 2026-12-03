# DevTrellis — Database Setup

This document explains how to apply the DevTrellis database migrations to a Supabase project.

---

## Prerequisites

- A [Supabase](https://supabase.com) project (free tier is sufficient).
- Your Supabase project URL and service-role key (from **Project Settings → API**).
- These values set in `server/.env` — see `server/.env.example`.

---

## Migration files

Migrations live in `database/migrations/` and must be applied **in order**:

| File | Purpose |
|------|---------|
| `001_initial_schema.sql` | All tables, indexes, and trigger functions |
| `002_rls_policies.sql` | Row Level Security — enable and create policies |
| `003_seed_learning_paths.sql` | Three initial learning paths (JavaScript × 2, Python × 1) |
| `004_seed_challenges.sql` | Five challenges per learning path (15 total) |
| `005_progress_diagnostic_status.sql` | Adds the latest diagnostic outcome to each user's challenge progress |
| `006_diagnostics_status.sql` | Stores the engine-reported status for standalone and submission diagnostics |
| `007_supabase_security_hardening.sql` | Hardens Supabase trigger functions and RLS predicates |
| `008_expand_learning_catalogue.sql` | Adds HTML & CSS Foundations and Node.js & Express Fundamentals |

All files are **idempotent** — safe to run more than once:
- Tables use `CREATE TABLE IF NOT EXISTS`
- Indexes use `CREATE INDEX IF NOT EXISTS`
- Policies use `CREATE POLICY IF NOT EXISTS`
- Seed rows use `INSERT … ON CONFLICT (id) DO NOTHING`
- Triggers use `DROP TRIGGER IF EXISTS … CREATE TRIGGER`
- Functions use `CREATE OR REPLACE FUNCTION`

---

## Option A — Supabase SQL Editor (recommended for initial setup)

1. Open your Supabase project in the browser.
2. Go to **SQL Editor** (left sidebar).
3. Click **New query**.
4. Paste the contents of `001_initial_schema.sql` and click **Run**.
5. Repeat for `002_rls_policies.sql`, `003_seed_learning_paths.sql`, `004_seed_challenges.sql`, `005_progress_diagnostic_status.sql`, and `006_diagnostics_status.sql`, `007_supabase_security_hardening.sql`, and `008_expand_learning_catalogue.sql`.
6. Confirm in **Table Editor** that all tables are visible.

---

## Option B — Supabase CLI

If you have the [Supabase CLI](https://supabase.com/docs/guides/cli) installed and your project linked:

```bash
# Link to your project (run once)
supabase link --project-ref your-project-ref

# Apply each migration
supabase db execute --file database/migrations/001_initial_schema.sql
supabase db execute --file database/migrations/002_rls_policies.sql
supabase db execute --file database/migrations/003_seed_learning_paths.sql
supabase db execute --file database/migrations/004_seed_challenges.sql
supabase db execute --file database/migrations/005_progress_diagnostic_status.sql
supabase db execute --file database/migrations/006_diagnostics_status.sql
supabase db execute --file database/migrations/007_supabase_security_hardening.sql
supabase db execute --file database/migrations/008_expand_learning_catalogue.sql
```

---

## Option C — psql direct connection

Supabase projects expose a PostgreSQL connection string under **Project Settings → Database → Connection string (URI)**. Use the **direct** (not pooler) connection for DDL.

```bash
# Set your connection string (never commit this)
export DATABASE_URL="postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres"

psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql
psql "$DATABASE_URL" -f database/migrations/002_rls_policies.sql
psql "$DATABASE_URL" -f database/migrations/003_seed_learning_paths.sql
psql "$DATABASE_URL" -f database/migrations/004_seed_challenges.sql
psql "$DATABASE_URL" -f database/migrations/005_progress_diagnostic_status.sql
psql "$DATABASE_URL" -f database/migrations/006_diagnostics_status.sql
psql "$DATABASE_URL" -f database/migrations/007_supabase_security_hardening.sql
psql "$DATABASE_URL" -f database/migrations/008_expand_learning_catalogue.sql
```

---

## Verifying the migration

After running all eight files, confirm:

```sql
-- Should list all 9 application tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- Should return 5 learning paths
SELECT id, title, technology, difficulty FROM learning_paths ORDER BY order_index;

-- Should return 15 challenges (5 per path)
SELECT learning_path_id, COUNT(*) FROM challenges GROUP BY learning_path_id;

-- Should show RLS enabled on all user-data tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

---

## Expected tables after migration

| Table | Description |
|-------|-------------|
| `profiles` | One row per authenticated user |
| `learning_paths` | Admin-seeded learning paths |
| `enrolments` | User ↔ learning path memberships |
| `challenges` | Exercises within a learning path |
| `submissions` | User code submissions |
| `diagnostics` | Analysis results (linked or standalone) |
| `code_reviews` | Static code review results |
| `skill_records` | Estimated skill-progress indicators per user |
| `progress` | Per-user, per-challenge completion tracking |

---

## Security notes

- **Never commit** the Supabase `service_role` key or the `DATABASE_URL` connection string.
- The service-role key is used server-side only (`server/.env`).
- RLS policies in `002_rls_policies.sql` ensure that direct database connections can only read and write rows owned by the authenticated user.
- The `handle_new_user` trigger (in `001_initial_schema.sql`) creates a `profiles` row automatically when a new user signs up via Supabase Auth. It runs as `SECURITY DEFINER` to bypass RLS.

---

## Re-running migrations on an existing database

All migration files are idempotent. Re-running them will not duplicate data or drop existing rows. This makes them safe to re-apply after a schema correction.

---

## Resetting the database (development only)

To reset to a clean state in a development Supabase project:

1. In the Supabase dashboard, go to **SQL Editor**.
2. Run:

```sql
-- Drop all application tables (cascades to dependent objects)
DROP TABLE IF EXISTS progress, skill_records, code_reviews,
  diagnostics, submissions, challenges, enrolments,
  learning_paths, profiles CASCADE;

-- Drop trigger functions
DROP FUNCTION IF EXISTS set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
```

3. Re-apply all six migration files in order.

**Never run a database reset against a production project.**
