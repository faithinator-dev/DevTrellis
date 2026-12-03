'use strict';
const { z } = require('zod');
const idSchema = z.guid();
const sectionParamsSchema = z.object({ sectionId: idSchema }).strict();
const pathParamsSchema = z.object({ pathId: idSchema }).strict();
const submitQuizSchema = z.object({
 answers: z.record(z.string(), z.number().int().min(0).max(3)).refine((v)=>Object.keys(v).length>0 && Object.keys(v).length<=20,'Submit selected options for the quiz questions.'),
}).strict();
module.exports = { sectionParamsSchema, pathParamsSchema, submitQuizSchema };
