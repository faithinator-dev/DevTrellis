'use strict';

const { Router } = require('express');
const controller = require('./controller');
const {
  listChallengesQuerySchema,
  challengeParamsSchema,
} = require('./schema');
const validate = require('../../middleware/validate');
const authMiddleware = require('../../middleware/auth');

const router = Router();

router.use(authMiddleware);
router.get('/challenges', validate(listChallengesQuerySchema, 'query'), controller.listChallenges);
router.get('/challenges/:id', validate(challengeParamsSchema, 'params'), controller.getChallenge);

module.exports = router;
