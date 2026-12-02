'use strict';

const { Router } = require('express');
const authMiddleware = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./controller');
const { progressQuerySchema } = require('./schema');

const router = Router();
router.use(authMiddleware);
router.get('/progress', validate(progressQuerySchema, 'query'), controller.progress);
router.get('/analytics/overview', controller.overview);

module.exports = router;
