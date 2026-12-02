'use strict';

const { z } = require('zod');

const analyzeDiagnosticSchema = z.object({
  language: z.string().trim().min(1).max(50),
  code: z.string().max(50000).optional().default(''),
  errorMessage: z.string().trim().max(10000).optional().default(''),
  stackTrace: z.string().max(20000).optional().default(''),
}).strict().refine(
  (input) => Boolean(input.code.trim() || input.errorMessage || input.stackTrace.trim()),
  { message: 'Provide code, an error message, or a stack trace to analyze.', path: ['code'] },
);

const diagnosticHistoryQuerySchema = z.object({
  language: z.string().trim().min(1).max(50).optional(),
  diagnosticStatus: z.enum(['clean', 'issues_found', 'analysis_failed']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();

module.exports = { analyzeDiagnosticSchema, diagnosticHistoryQuerySchema };
