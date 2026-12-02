'use strict';

const { z } = require('zod');

const progressQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  completionStatus: z.enum(['needs_improvement', 'completed']).optional(),
}).strict();

module.exports = { progressQuerySchema };
