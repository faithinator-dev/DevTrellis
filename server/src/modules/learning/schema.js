'use strict';

const { z } = require('zod');

const listLearningPathsQuerySchema = z.object({
  technology: z.string().trim().min(1).max(50).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

// PostgreSQL accepts UUID-shaped identifiers even when deterministic seed
// values do not use RFC 4122 variant/version bits. Validate the DB UUID shape.
const learningPathParamsSchema = z.object({
  id: z.guid(),
}).strict();

module.exports = { listLearningPathsQuerySchema, learningPathParamsSchema };
