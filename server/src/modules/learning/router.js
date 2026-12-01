'use strict';

const { Router } = require('express');
const controller = require('./controller');
const {
  listLearningPathsQuerySchema,
  learningPathParamsSchema,
} = require('./schema');
const validate = require('../../middleware/validate');
const authMiddleware = require('../../middleware/auth');

const router = Router();

router.use(authMiddleware);
router.get('/learning-paths', validate(listLearningPathsQuerySchema, 'query'), controller.listLearningPaths);
router.get('/learning-paths/:id', validate(learningPathParamsSchema, 'params'), controller.getLearningPath);
router.post('/learning-paths/:id/enrol', validate(learningPathParamsSchema, 'params'), controller.enrol);
router.delete('/learning-paths/:id/enrol', validate(learningPathParamsSchema, 'params'), controller.withdraw);

module.exports = router;
