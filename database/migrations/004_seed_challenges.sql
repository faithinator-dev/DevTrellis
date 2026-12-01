-- ============================================================
-- DevTrellis — Migration 004: Seed Challenges
-- ============================================================
-- Safe to re-run: uses INSERT ... ON CONFLICT DO NOTHING.
-- Run after 003_seed_learning_paths.sql.
--
-- Seeds 5 challenges per learning path (15 total).
-- UUIDs are hard-coded and deterministic.
--
-- learning_path_id references:
--   javascript beginner:     a1b2c3d4-0001-0001-0001-000000000001
--   javascript intermediate: a1b2c3d4-0002-0002-0002-000000000002
--   python beginner:         a1b2c3d4-0003-0003-0003-000000000003
-- ============================================================

INSERT INTO challenges (
  id,
  learning_path_id,
  title,
  description,
  difficulty,
  technology,
  requirements,
  example_inputs,
  expected_outputs,
  hints,
  order_index,
  is_published
) VALUES

-- ================================================================
-- PATH 1: JavaScript Fundamentals (beginner)
-- ================================================================

-- Challenge 1-1
(
  'c0000001-0001-0001-0001-000000000001',
  'a1b2c3d4-0001-0001-0001-000000000001',
  'Variables and Data Types',
  'Demonstrate your understanding of JavaScript variable declarations and data types. Declare variables of different types and log their values and types to the console.',
  'beginner',
  'javascript',
  '[
    {"text": "Declare a string variable named greeting with the value \"Hello, DevTrellis\""},
    {"text": "Declare a number variable named year with the current year"},
    {"text": "Declare a boolean variable named isLearning set to true"},
    {"text": "Log the value and typeof each variable to the console"}
  ]'::jsonb,
  '[
    {"label": "Example declaration", "value": "const greeting = ''Hello, DevTrellis'';"}
  ]'::jsonb,
  '[
    {"label": "Console output", "value": "Hello, DevTrellis string\n2026 number\ntrue boolean"}
  ]'::jsonb,
  '[
    {"text": "Use const for values that will not change."},
    {"text": "typeof returns a string representing the data type."}
  ]'::jsonb,
  1,
  TRUE
),

-- Challenge 1-2
(
  'c0000001-0001-0001-0001-000000000002',
  'a1b2c3d4-0001-0001-0001-000000000001',
  'Conditional Statements',
  'Write a function that takes a numeric score and returns a grade string based on defined thresholds. Practice if/else if/else branching.',
  'beginner',
  'javascript',
  '[
    {"text": "Create a function named getGrade(score)"},
    {"text": "Return \"A\" for scores 90 and above"},
    {"text": "Return \"B\" for scores 80–89"},
    {"text": "Return \"C\" for scores 70–79"},
    {"text": "Return \"F\" for scores below 70"}
  ]'::jsonb,
  '[
    {"label": "Call", "value": "getGrade(95)"},
    {"label": "Call", "value": "getGrade(72)"},
    {"label": "Call", "value": "getGrade(55)"}
  ]'::jsonb,
  '[
    {"label": "Returns", "value": "\"A\""},
    {"label": "Returns", "value": "\"C\""},
    {"label": "Returns", "value": "\"F\""}
  ]'::jsonb,
  '[
    {"text": "Use if / else if / else — not switch — for this exercise."},
    {"text": "Consider the boundary values: score >= 90, score >= 80, score >= 70."}
  ]'::jsonb,
  2,
  TRUE
),

-- Challenge 1-3
(
  'c0000001-0001-0001-0001-000000000003',
  'a1b2c3d4-0001-0001-0001-000000000001',
  'Loops and Iteration',
  'Write a function that uses a for loop to sum all integers from 1 to n (inclusive). Then write a second function that filters an array to only even numbers.',
  'beginner',
  'javascript',
  '[
    {"text": "Create sumTo(n) that returns the sum of integers 1 through n using a for loop"},
    {"text": "Create filterEvens(arr) that returns a new array containing only the even numbers from arr"}
  ]'::jsonb,
  '[
    {"label": "sumTo(5)", "value": "sumTo(5)"},
    {"label": "filterEvens", "value": "filterEvens([1,2,3,4,5,6])"}
  ]'::jsonb,
  '[
    {"label": "sumTo(5) result", "value": "15"},
    {"label": "filterEvens result", "value": "[2, 4, 6]"}
  ]'::jsonb,
  '[
    {"text": "For sumTo, initialise a total variable to 0 and add i on each iteration."},
    {"text": "For filterEvens, use the modulo operator: n % 2 === 0 means even."}
  ]'::jsonb,
  3,
  TRUE
),

-- Challenge 1-4
(
  'c0000001-0001-0001-0001-000000000004',
  'a1b2c3d4-0001-0001-0001-000000000001',
  'Functions and Scope',
  'Explore function declarations, expressions, and variable scope. Understand the difference between global, function, and block scope through hands-on examples.',
  'beginner',
  'javascript',
  '[
    {"text": "Write a function declaration named double(n) that returns n * 2"},
    {"text": "Write a function expression named triple assigned to a const variable"},
    {"text": "Demonstrate that a let variable declared inside an if block is not accessible outside it"},
    {"text": "Log the results of double(4) and triple(4)"}
  ]'::jsonb,
  '[
    {"label": "double(4)", "value": "double(4)"},
    {"label": "triple(4)", "value": "triple(4)"}
  ]'::jsonb,
  '[
    {"label": "double(4) result", "value": "8"},
    {"label": "triple(4) result", "value": "12"}
  ]'::jsonb,
  '[
    {"text": "A function declaration is hoisted; a function expression is not."},
    {"text": "let and const are block-scoped. var is function-scoped."}
  ]'::jsonb,
  4,
  TRUE
),

-- Challenge 1-5
(
  'c0000001-0001-0001-0001-000000000005',
  'a1b2c3d4-0001-0001-0001-000000000001',
  'Arrays and Objects',
  'Practice the most common array methods and object manipulation patterns used daily in JavaScript development.',
  'beginner',
  'javascript',
  '[
    {"text": "Create an array of 5 programming languages and use map() to return them in uppercase"},
    {"text": "Use filter() to keep only languages longer than 6 characters"},
    {"text": "Create an object representing a developer with name, language, and yearsOfExperience properties"},
    {"text": "Add a new property skill to the object after creation"},
    {"text": "Destructure name and language from the object into separate variables"}
  ]'::jsonb,
  '[
    {"label": "Example array", "value": "[\"python\", \"javascript\", \"dart\", \"go\", \"rust\"]"}
  ]'::jsonb,
  '[
    {"label": "map result", "value": "[\"PYTHON\", \"JAVASCRIPT\", \"DART\", \"GO\", \"RUST\"]"},
    {"label": "filter result", "value": "[\"javascript\"]"}
  ]'::jsonb,
  '[
    {"text": "Array methods map, filter, and reduce do not mutate the original array."},
    {"text": "Object destructuring: const { name, language } = developer;"}
  ]'::jsonb,
  5,
  TRUE
),

-- ================================================================
-- PATH 2: JavaScript Async & APIs (intermediate)
-- ================================================================

-- Challenge 2-1
(
  'c0000002-0002-0002-0002-000000000001',
  'a1b2c3d4-0002-0002-0002-000000000002',
  'Callbacks and the Event Loop',
  'Understand how JavaScript handles asynchronous operations using callbacks. Predict the execution order of synchronous and asynchronous code.',
  'intermediate',
  'javascript',
  '[
    {"text": "Write a function withDelay(message, ms, callback) that calls callback(message) after ms milliseconds using setTimeout"},
    {"text": "Call withDelay with three different messages and different delays"},
    {"text": "Before running the code, write a comment predicting the order the messages will appear"},
    {"text": "Explain in a comment why setTimeout callbacks run after synchronous code even with a 0ms delay"}
  ]'::jsonb,
  '[
    {"label": "Example call", "value": "withDelay(''first'', 100, console.log);\nwithDelay(''second'', 50, console.log);\nconsole.log(''third'');"}
  ]'::jsonb,
  '[
    {"label": "Console order", "value": "third\nsecond\nfirst"}
  ]'::jsonb,
  '[
    {"text": "Synchronous code runs before any callbacks, regardless of timeout value."},
    {"text": "The event loop picks up callbacks only when the call stack is empty."}
  ]'::jsonb,
  1,
  TRUE
),

-- Challenge 2-2
(
  'c0000002-0002-0002-0002-000000000002',
  'a1b2c3d4-0002-0002-0002-000000000002',
  'Promises',
  'Rewrite a callback-based function using Promises. Chain .then() handlers and handle errors with .catch().',
  'intermediate',
  'javascript',
  '[
    {"text": "Write a function fetchUser(id) that returns a Promise"},
    {"text": "The Promise should resolve with { id, name: ''User '' + id } after a 50ms delay"},
    {"text": "The Promise should reject with new Error(''User not found'') if id is null or undefined"},
    {"text": "Call fetchUser with a valid id and chain .then() to log the user, and .catch() to log the error message"},
    {"text": "Call fetchUser with null and verify the catch handler runs"}
  ]'::jsonb,
  '[
    {"label": "Valid call", "value": "fetchUser(42).then(console.log).catch(console.error)"},
    {"label": "Invalid call", "value": "fetchUser(null).then(console.log).catch(e => console.log(e.message))"}
  ]'::jsonb,
  '[
    {"label": "Valid result", "value": "{ id: 42, name: ''User 42'' }"},
    {"label": "Invalid result", "value": "User not found"}
  ]'::jsonb,
  '[
    {"text": "new Promise((resolve, reject) => { ... }) — call resolve for success, reject for failure."},
    {"text": ".catch() at the end of a chain handles any rejection from the whole chain."}
  ]'::jsonb,
  2,
  TRUE
),

-- Challenge 2-3
(
  'c0000002-0002-0002-0002-000000000003',
  'a1b2c3d4-0002-0002-0002-000000000002',
  'Async/Await',
  'Convert Promise chains to cleaner async/await syntax. Write an async function that calls two sequential asynchronous operations and handles errors with try/catch.',
  'intermediate',
  'javascript',
  '[
    {"text": "Write an async function getUserPosts(userId) that simulates two sequential async operations"},
    {"text": "First, fetch a user object (simulate with a resolved Promise delayed 30ms)"},
    {"text": "Then, fetch posts for that user (simulate with a resolved Promise delayed 30ms)"},
    {"text": "Return an object { user, posts }"},
    {"text": "Wrap the entire function body in try/catch and re-throw errors with a descriptive message"}
  ]'::jsonb,
  '[
    {"label": "Call", "value": "const result = await getUserPosts(1);\nconsole.log(result.user, result.posts.length);"}
  ]'::jsonb,
  '[
    {"label": "Expected shape", "value": "{ user: { id: 1 }, posts: [...] }"}
  ]'::jsonb,
  '[
    {"text": "await pauses execution inside an async function until the Promise settles."},
    {"text": "try/catch in an async function catches both synchronous errors and rejected Promises."}
  ]'::jsonb,
  3,
  TRUE
),

-- Challenge 2-4
(
  'c0000002-0002-0002-0002-000000000004',
  'a1b2c3d4-0002-0002-0002-000000000002',
  'Fetch API and Error Handling',
  'Use the Fetch API to retrieve data from a public REST API. Handle network errors, non-OK HTTP responses, and JSON parsing separately.',
  'intermediate',
  'javascript',
  '[
    {"text": "Write an async function getPost(id) that fetches from https://jsonplaceholder.typicode.com/posts/{id}"},
    {"text": "If the response status is not ok (response.ok === false), throw an Error with the status code"},
    {"text": "Parse the response as JSON and return it"},
    {"text": "In a try/catch, call getPost(1) and log the post title"},
    {"text": "Call getPost(99999) and log the error message when the response is not found"}
  ]'::jsonb,
  '[
    {"label": "Successful call", "value": "getPost(1) → logs post title"},
    {"label": "Not found", "value": "getPost(99999) → logs error"}
  ]'::jsonb,
  '[
    {"label": "Success structure", "value": "{ userId, id, title, body }"},
    {"label": "Error message", "value": "HTTP error: 404"}
  ]'::jsonb,
  '[
    {"text": "fetch() only rejects on network failure — a 404 is a successful HTTP response from fetch''s perspective."},
    {"text": "Always check response.ok before calling response.json()."}
  ]'::jsonb,
  4,
  TRUE
),

-- Challenge 2-5
(
  'c0000002-0002-0002-0002-000000000005',
  'a1b2c3d4-0002-0002-0002-000000000002',
  'Promise.all and Parallel Requests',
  'Run multiple async operations in parallel using Promise.all. Understand when to use parallel versus sequential execution.',
  'intermediate',
  'javascript',
  '[
    {"text": "Write an async function getMultiplePosts(ids) that takes an array of post IDs"},
    {"text": "Fetch all posts in parallel using Promise.all"},
    {"text": "Return an array of post objects in the same order as the input IDs"},
    {"text": "If any single fetch fails, the whole function should reject — do not swallow errors"},
    {"text": "Compare this approach to sequential await calls and add a comment explaining the performance difference"}
  ]'::jsonb,
  '[
    {"label": "Call", "value": "const posts = await getMultiplePosts([1, 2, 3]);\nconsole.log(posts.length);"}
  ]'::jsonb,
  '[
    {"label": "Result", "value": "3 (array of 3 post objects)"}
  ]'::jsonb,
  '[
    {"text": "Promise.all([p1, p2, p3]) runs all three in parallel and resolves when all complete."},
    {"text": "If any Promise rejects, Promise.all rejects immediately — use Promise.allSettled if you need partial results."}
  ]'::jsonb,
  5,
  TRUE
),

-- ================================================================
-- PATH 3: Python Fundamentals (beginner)
-- ================================================================

-- Challenge 3-1
(
  'c0000003-0003-0003-0003-000000000001',
  'a1b2c3d4-0003-0003-0003-000000000003',
  'Variables and Built-in Types',
  'Get comfortable with Python''s dynamic typing and built-in data types. Declare variables, check their types, and perform basic operations.',
  'beginner',
  'python',
  '[
    {"text": "Declare a string variable name with your name as the value"},
    {"text": "Declare an integer variable age and a float variable height"},
    {"text": "Print the type of each variable using type()"},
    {"text": "Concatenate name with a greeting string and print the result"},
    {"text": "Convert age to a string using str() and include it in a printed sentence"}
  ]'::jsonb,
  '[
    {"label": "Example", "value": "name = ''Alice''\nage = 30\nheight = 1.72"}
  ]'::jsonb,
  '[
    {"label": "type output", "value": "<class ''str''>\n<class ''int''>\n<class ''float''>"},
    {"label": "greeting", "value": "Hello, Alice"}
  ]'::jsonb,
  '[
    {"text": "Use type(variable) to inspect the type at runtime."},
    {"text": "String concatenation with + requires all operands to be strings — use str() to convert numbers."}
  ]'::jsonb,
  1,
  TRUE
),

-- Challenge 3-2
(
  'c0000003-0003-0003-0003-000000000002',
  'a1b2c3d4-0003-0003-0003-000000000003',
  'Conditionals and Comparisons',
  'Write Python conditional statements to implement a simple decision-making function. Practice if/elif/else and comparison operators.',
  'beginner',
  'python',
  '[
    {"text": "Write a function classify_bmi(bmi) that returns a category string"},
    {"text": "Return \"Underweight\" for bmi < 18.5"},
    {"text": "Return \"Normal\" for 18.5 <= bmi < 25"},
    {"text": "Return \"Overweight\" for 25 <= bmi < 30"},
    {"text": "Return \"Obese\" for bmi >= 30"}
  ]'::jsonb,
  '[
    {"label": "classify_bmi(17.0)", "value": "classify_bmi(17.0)"},
    {"label": "classify_bmi(22.5)", "value": "classify_bmi(22.5)"},
    {"label": "classify_bmi(31.0)", "value": "classify_bmi(31.0)"}
  ]'::jsonb,
  '[
    {"label": "17.0", "value": "\"Underweight\""},
    {"label": "22.5", "value": "\"Normal\""},
    {"label": "31.0", "value": "\"Obese\""}
  ]'::jsonb,
  '[
    {"text": "Python uses elif (not else if) for additional branches."},
    {"text": "Chained comparisons work: 18.5 <= bmi < 25 is valid Python."}
  ]'::jsonb,
  2,
  TRUE
),

-- Challenge 3-3
(
  'c0000003-0003-0003-0003-000000000003',
  'a1b2c3d4-0003-0003-0003-000000000003',
  'Loops and List Comprehensions',
  'Practice Python''s for and while loops, then rewrite a loop as a list comprehension.',
  'beginner',
  'python',
  '[
    {"text": "Write a for loop that prints the squares of numbers 1 through 10"},
    {"text": "Write a while loop that counts down from 5 to 1 and prints each number"},
    {"text": "Rewrite the squares loop as a list comprehension assigned to a variable squares"},
    {"text": "Print squares"}
  ]'::jsonb,
  '[
    {"label": "List comprehension", "value": "squares = [n**2 for n in range(1, 11)]"}
  ]'::jsonb,
  '[
    {"label": "squares", "value": "[1, 4, 9, 16, 25, 36, 49, 64, 81, 100]"}
  ]'::jsonb,
  '[
    {"text": "range(1, 11) produces integers from 1 to 10 inclusive."},
    {"text": "List comprehensions are preferred over loops when building a new list from an iterable."}
  ]'::jsonb,
  3,
  TRUE
),

-- Challenge 3-4
(
  'c0000003-0003-0003-0003-000000000004',
  'a1b2c3d4-0003-0003-0003-000000000003',
  'Functions and Parameters',
  'Write Python functions with required and optional parameters. Use return values and understand local scope.',
  'beginner',
  'python',
  '[
    {"text": "Write a function greet(name, greeting=\"Hello\") with a default parameter"},
    {"text": "Write a function add_all(*numbers) that accepts any number of arguments and returns their sum"},
    {"text": "Write a function describe(**kwargs) that accepts keyword arguments and prints each key: value pair"},
    {"text": "Call each function with different arguments to demonstrate the parameter types"}
  ]'::jsonb,
  '[
    {"label": "greet()", "value": "greet(''Alice'')\ngreet(''Bob'', ''Hi'')"},
    {"label": "add_all()", "value": "add_all(1, 2, 3, 4)"},
    {"label": "describe()", "value": "describe(language=''python'', level=''beginner'')"}
  ]'::jsonb,
  '[
    {"label": "greet results", "value": "Hello, Alice\nHi, Bob"},
    {"label": "add_all result", "value": "10"},
    {"label": "describe output", "value": "language: python\nlevel: beginner"}
  ]'::jsonb,
  '[
    {"text": "Default parameter values must come after non-default parameters."},
    {"text": "*args collects positional arguments into a tuple; **kwargs collects keyword arguments into a dict."}
  ]'::jsonb,
  4,
  TRUE
),

-- Challenge 3-5
(
  'c0000003-0003-0003-0003-000000000005',
  'a1b2c3d4-0003-0003-0003-000000000003',
  'Lists and Dictionaries',
  'Master Python''s two most essential data structures. Practice common list operations and dictionary manipulation.',
  'beginner',
  'python',
  '[
    {"text": "Create a list of 5 cities and sort it alphabetically"},
    {"text": "Append a new city, then remove the first item from the original list"},
    {"text": "Create a dictionary representing a book with keys: title, author, year, and pages"},
    {"text": "Add a genres key with a list value"},
    {"text": "Iterate over the dictionary and print each key and value"},
    {"text": "Use .get() with a default to safely access a key that may not exist"}
  ]'::jsonb,
  '[
    {"label": "Example dict", "value": "book = {''title'': ''Clean Code'', ''author'': ''Robert Martin'', ''year'': 2008, ''pages'': 431}"}
  ]'::jsonb,
  '[
    {"label": "Sorted cities", "value": "Alphabetically sorted list"},
    {"label": "Dict iteration", "value": "title: Clean Code\nauthor: Robert Martin\n..."}
  ]'::jsonb,
  '[
    {"text": "list.sort() sorts in place; sorted(list) returns a new sorted list."},
    {"text": "dict.get(''key'', default) returns the default instead of raising KeyError if key is missing."}
  ]'::jsonb,
  5,
  TRUE
)

ON CONFLICT (id) DO NOTHING;
