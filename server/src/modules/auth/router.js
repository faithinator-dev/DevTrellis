'use strict';

const { Router } = require('express');
const controller = require('./controller');
const { registerSchema, loginSchema, updateProfileSchema } = require('./schema');
const validate = require('../../middleware/validate');
const authMiddleware = require('../../middleware/auth');
const { authLimiter } = require('../../middleware/rateLimiter');

const router = Router();

router.get('/auth/config', controller.publicConfig);
router.post('/auth/register', authLimiter, validate(registerSchema), controller.register);
router.post('/auth/login', authLimiter, validate(loginSchema), controller.login);

router.get('/profile', authMiddleware, controller.getProfile);
router.patch('/profile', authMiddleware, validate(updateProfileSchema), controller.updateProfile);

module.exports = router;
