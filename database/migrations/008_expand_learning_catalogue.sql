-- DevTrellis migration 008: expand the learning catalogue to five paths.
-- Safe to re-run: deterministic IDs + ON CONFLICT DO NOTHING.

INSERT INTO public.learning_paths
  (id, title, description, technology, difficulty, objectives, order_index, is_published)
VALUES
  ('b1b2c3d4-1004-4104-8104-100000000004',
   'HTML & CSS Foundations',
   'Build accessible, responsive interfaces with semantic HTML, modern CSS layout, forms, and reusable design patterns.',
   'html', 'beginner',
   ARRAY['Structure pages with semantic HTML','Build accessible forms and navigation','Use CSS selectors and the box model','Create responsive layouts with Flexbox and Grid','Apply reusable visual design patterns'],
   4, TRUE),
  ('b1b2c3d4-1005-4105-8105-100000000005',
   'Node.js & Express Fundamentals',
   'Build server-side applications with Node.js, Express routing, middleware, validation, REST APIs, and secure data handling.',
   'nodejs', 'intermediate',
   ARRAY['Understand the Node.js runtime and modules','Create Express routes and controllers','Use middleware and request validation','Design REST API responses and errors','Connect services to persistent data safely'],
   5, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.challenges
  (id, learning_path_id, title, description, difficulty, technology, requirements,
   example_inputs, expected_outputs, hints, order_index, is_published)
VALUES
  ('d0000004-1004-4104-8104-100000000001','b1b2c3d4-1004-4104-8104-100000000004','Semantic Page Structure','Create a semantic HTML page for a developer portfolio.','beginner','html',
   '[{"text":"Use header, nav, main, section and footer landmarks"},{"text":"Add one h1 and a logical heading hierarchy"},{"text":"Use descriptive link text"}]'::jsonb,
   '[{"label":"Page","value":"A one-page portfolio"}]'::jsonb,'[{"label":"Expected","value":"Semantic, navigable document structure"}]'::jsonb,'[{"text":"Choose elements for meaning, not appearance."}]'::jsonb,1,TRUE),
  ('d0000004-1004-4104-8104-100000000002','b1b2c3d4-1004-4104-8104-100000000004','Accessible Forms','Build a contact form with accessible labels and native validation.','beginner','html',
   '[{"text":"Add name, email and message fields"},{"text":"Associate every input with a label"},{"text":"Use required and suitable input types"},{"text":"Add a submit button"}]'::jsonb,
   '[{"label":"Fields","value":"Name, email, message"}]'::jsonb,'[{"label":"Expected","value":"Keyboard and screen-reader friendly form"}]'::jsonb,'[{"text":"Use label for/id pairs and type=email."}]'::jsonb,2,TRUE),
  ('d0000004-1004-4104-8104-100000000003','b1b2c3d4-1004-4104-8104-100000000004','CSS Box Model','Style a card using padding, border, margin and box sizing.','beginner','css',
   '[{"text":"Create a card with padding, border and margin"},{"text":"Apply box-sizing:border-box"},{"text":"Keep the card width responsive"}]'::jsonb,
   '[{"label":"Component","value":"Profile card"}]'::jsonb,'[{"label":"Expected","value":"Predictable card dimensions"}]'::jsonb,'[{"text":"Remember content + padding + border."}]'::jsonb,3,TRUE),
  ('d0000004-1004-4104-8104-100000000004','b1b2c3d4-1004-4104-8104-100000000004','Responsive Layout','Create a two-column layout that becomes one column on small screens.','beginner','css',
   '[{"text":"Use CSS Grid or Flexbox"},{"text":"Add a breakpoint for narrow screens"},{"text":"Avoid horizontal overflow"}]'::jsonb,
   '[{"label":"Viewport","value":"375px and 1280px"}]'::jsonb,'[{"label":"Expected","value":"One column on mobile, two on desktop"}]'::jsonb,'[{"text":"Use minmax() or a media query."}]'::jsonb,4,TRUE),
  ('d0000004-1004-4104-8104-100000000005','b1b2c3d4-1004-4104-8104-100000000004','Flexbox Navigation','Build a responsive navigation bar with Flexbox.','beginner','css',
   '[{"text":"Align brand and navigation links"},{"text":"Allow links to wrap or collapse gracefully"},{"text":"Preserve visible keyboard focus"}]'::jsonb,
   '[{"label":"Items","value":"Brand, Home, Courses, Profile"}]'::jsonb,'[{"label":"Expected","value":"Aligned navigation without overflow"}]'::jsonb,'[{"text":"Use display:flex, gap and flex-wrap."}]'::jsonb,5,TRUE),
  ('d0000005-1005-4105-8105-100000000001','b1b2c3d4-1005-4105-8105-100000000005','Node Modules','Organise a small Node.js app into reusable modules.','beginner','nodejs',
   '[{"text":"Create a module that exports a function"},{"text":"Import it from another file"},{"text":"Use CommonJS or ES modules consistently"}]'::jsonb,
   '[{"label":"App","value":"Two JavaScript files"}]'::jsonb,'[{"label":"Expected","value":"Imported function returns expected result"}]'::jsonb,'[{"text":"Keep module boundaries explicit."}]'::jsonb,1,TRUE),
  ('d0000005-1005-4105-8105-100000000002','b1b2c3d4-1005-4105-8105-100000000005','Express Routes','Create REST endpoints for a simple task resource.','intermediate','nodejs',
   '[{"text":"Create GET and POST routes"},{"text":"Return JSON responses"},{"text":"Use appropriate HTTP status codes"}]'::jsonb,
   '[{"label":"Resource","value":"Tasks"}]'::jsonb,'[{"label":"Expected","value":"GET lists tasks; POST creates one"}]'::jsonb,'[{"text":"Separate route registration from handler logic."}]'::jsonb,2,TRUE),
  ('d0000005-1005-4105-8105-100000000003','b1b2c3d4-1005-4105-8105-100000000005','Middleware & Validation','Validate request input before business logic runs.','intermediate','nodejs',
   '[{"text":"Write middleware that validates a request body"},{"text":"Return 400 for invalid input"},{"text":"Call next only for valid input"}]'::jsonb,
   '[{"label":"Payload","value":"{ title: string }"}]'::jsonb,'[{"label":"Expected","value":"Invalid input never reaches the controller"}]'::jsonb,'[{"text":"Middleware should have one clear responsibility."}]'::jsonb,3,TRUE),
  ('d0000005-1005-4105-8105-100000000004','b1b2c3d4-1005-4105-8105-100000000005','REST Error Handling','Implement consistent API error responses.','intermediate','nodejs',
   '[{"text":"Handle not-found and validation errors"},{"text":"Return JSON with a stable error code and message"},{"text":"Avoid leaking stack traces to clients"}]'::jsonb,
   '[{"label":"Cases","value":"404 and 400 responses"}]'::jsonb,'[{"label":"Expected","value":"Consistent safe error envelope"}]'::jsonb,'[{"text":"Centralise error handling in Express middleware."}]'::jsonb,4,TRUE),
  ('d0000005-1005-4105-8105-100000000005','b1b2c3d4-1005-4105-8105-100000000005','Service & Data Boundaries','Separate HTTP concerns from business and data logic.','intermediate','nodejs',
   '[{"text":"Create a service function for business logic"},{"text":"Keep controllers focused on HTTP input/output"},{"text":"Handle database errors without exposing secrets"}]'::jsonb,
   '[{"label":"Flow","value":"Router → Controller → Service → Repository"}]'::jsonb,'[{"label":"Expected","value":"Testable separation of concerns"}]'::jsonb,'[{"text":"Inject dependencies where practical."}]'::jsonb,5,TRUE)
ON CONFLICT (id) DO NOTHING;
