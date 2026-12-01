'use strict';

const { z } = require('zod');

const listLearningPathsQuerySchema = z.object({
  technology: z.string().trim().min(1).max(50).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

const learningPathParamsSchema = z.object({
  id: z.string().uuid(),
}).strict();

module.exports = { listLearningPathsQuerySchema, learningPathParamsSchema };
