'use strict';

const { Router } = require('express');
const authMiddleware = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./controller');
const { createReviewSchema, listReviewsQuerySchema, reviewParamsSchema } = require('./schema');

const router = Router();
router.use(authMiddleware);
router.post('/reviews', validate(createReviewSchema), controller.create);
router.get('/reviews', validate(listReviewsQuerySchema, 'query'), controller.list);
router.get('/reviews/:id', validate(reviewParamsSchema, 'params'), controller.getById);

module.exports = router;
