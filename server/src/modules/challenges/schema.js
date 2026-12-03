'use strict';

const { z } = require('zod');

const listChallengesQuerySchema = z.object({
  learningPathId: z.guid().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  technology: z.string().trim().min(1).max(50).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

const challengeParamsSchema = z.object({
  id: z.guid(), // PostgreSQL accepts the UUID-shaped deterministic seed IDs used by this project.
}).strict();

module.exports = { listChallengesQuerySchema, challengeParamsSchema };
