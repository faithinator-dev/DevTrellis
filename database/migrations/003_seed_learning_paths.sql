-- ============================================================
-- DevTrellis — Migration 003: Seed Learning Paths
-- ============================================================
-- Safe to re-run: uses INSERT ... ON CONFLICT DO NOTHING.
-- Run after 002_rls_policies.sql.
--
-- Seeds 3 learning paths across 2 technologies:
--   - JavaScript Fundamentals   (beginner)     technology: javascript
--   - JavaScript Async & APIs   (intermediate) technology: javascript
--   - Python Fundamentals       (beginner)     technology: python
--
-- UUIDs are hard-coded and deterministic so that
-- 004_seed_challenges.sql can reference them directly.
-- ============================================================

INSERT INTO learning_paths (
  id,
  title,
  description,
  technology,
  difficulty,
  objectives,
  order_index,
  is_published
) VALUES

-- ----------------------------------------------------------------
-- Path 1: JavaScript Fundamentals (beginner)
-- ----------------------------------------------------------------
(
  'a1b2c3d4-0001-0001-0001-000000000001',
  'JavaScript Fundamentals',
  'Master the core building blocks of JavaScript: variables, data types, control flow, functions, and basic array and object manipulation. This path gives you a solid foundation for all future JavaScript development.',
  'javascript',
  'beginner',
  ARRAY[
    'Understand JavaScript variables and data types',
    'Write conditional statements and loops',
    'Define and call functions',
    'Work with arrays and objects',
    'Read and interpret basic error messages'
  ],
  1,
  TRUE
),

-- ----------------------------------------------------------------
-- Path 2: JavaScript Async & APIs (intermediate)
-- ----------------------------------------------------------------
(
  'a1b2c3d4-0002-0002-0002-000000000002',
  'JavaScript Async & APIs',
  'Go beyond synchronous code. Learn how JavaScript handles asynchronous operations using callbacks, Promises, and async/await. Fetch data from external APIs and handle real-world error scenarios.',
  'javascript',
  'intermediate',
  ARRAY[
    'Understand the JavaScript event loop',
    'Use Promises to handle asynchronous operations',
    'Write clean async/await code',
    'Fetch and process data from REST APIs',
    'Handle async errors and edge cases gracefully'
  ],
  2,
  TRUE
),

-- ----------------------------------------------------------------
-- Path 3: Python Fundamentals (beginner)
-- ----------------------------------------------------------------
(
  'a1b2c3d4-0003-0003-0003-000000000003',
  'Python Fundamentals',
  'Start your Python journey. Learn Python''s clean syntax, essential data structures, control flow patterns, and how to write reusable functions. Build a foundation you can use for scripting, data work, or backend development.',
  'python',
  'beginner',
  ARRAY[
    'Understand Python variables and built-in types',
    'Write if/elif/else conditions and for/while loops',
    'Define functions with parameters and return values',
    'Work with lists, dictionaries, and tuples',
    'Read and understand Python tracebacks'
  ],
  3,
  TRUE
)

ON CONFLICT (id) DO NOTHING;
