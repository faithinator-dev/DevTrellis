'use strict';

const { Router } = require('express');
const controller = require('./controller');
const {
  listChallengesQuerySchema,
  challengeParamsSchema,
} = require('./schema');
const validate = require('../../middleware/validate');
const authMiddleware = require('../../middleware/auth');
const submissionController = require('./submission-controller');
const {
  createSubmissionSchema,
  listSubmissionsQuerySchema,
  submissionParamsSchema,
} = require('./submission-schema');

const router = Router();

router.use(authMiddleware);
router.get('/challenges', validate(listChallengesQuerySchema, 'query'), controller.listChallenges);
router.get('/challenges/:id', validate(challengeParamsSchema, 'params'), controller.getChallenge);

router.post('/submissions', validate(createSubmissionSchema), submissionController.createSubmission);
router.get('/submissions', validate(listSubmissionsQuerySchema, 'query'), submissionController.listSubmissions);
router.get('/submissions/:id', validate(submissionParamsSchema, 'params'), submissionController.getSubmission);
router.patch('/submissions/:id/complete', validate(submissionParamsSchema, 'params'), submissionController.markSubmissionComplete);

module.exports = router;
