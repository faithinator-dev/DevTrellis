'use strict';

const { Router } = require('express');
const authMiddleware = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./controller');
const {
  analyzeDiagnosticSchema,
  diagnosticHistoryQuerySchema,
} = require('./schema');

const router = Router();

router.use(authMiddleware);
router.post('/diagnostics/analyze', validate(analyzeDiagnosticSchema), controller.analyze);
router.get('/diagnostics/history', validate(diagnosticHistoryQuerySchema, 'query'), controller.history);

module.exports = router;
