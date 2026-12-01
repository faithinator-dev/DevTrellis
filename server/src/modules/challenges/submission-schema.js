'use strict';

const { z } = require('zod');

const createSubmissionSchema = z.object({
  challengeId: z.string().uuid(),
  sourceCode: z.string().min(1).max(50000),
  language: z.string().trim().min(1).max(50),
}).strict();

const listSubmissionsQuerySchema = z.object({
  challengeId: z.string().uuid().optional(),
  diagnosticStatus: z.enum(['clean', 'issues_found', 'analysis_failed']).optional(),
  challengeStatus: z.enum(['needs_improvement', 'completed']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

const submissionParamsSchema = z.object({ id: z.string().uuid() }).strict();

module.exports = { createSubmissionSchema, listSubmissionsQuerySchema, submissionParamsSchema };
