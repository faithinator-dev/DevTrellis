'use strict';

const { z } = require('zod');

const createReviewSchema = z.object({
  language: z.string().trim().min(1).max(50),
  sourceCode: z.string().min(1).max(50000),
}).strict();

const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  language: z.string().trim().min(1).max(50).optional(),
}).strict();

const reviewParamsSchema = z.object({ id: z.string().uuid() }).strict();

module.exports = { createReviewSchema, listReviewsQuerySchema, reviewParamsSchema };
