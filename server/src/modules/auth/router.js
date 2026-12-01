'use strict';

const { Router } = require('express');
const controller = require('./controller');
const { registerSchema, loginSchema, updateProfileSchema } = require('./schema');
const validate = require('../../middleware/validate');
const authMiddleware = require('../../middleware/auth');
const { authLimiter } = require('../../middleware/rateLimiter');

const router = Router();

// Public authentication endpoints. Apply the stricter limiter in addition
// to the app-wide limiter.
router.post('/auth/register', authLimiter, validate(registerSchema), controller.register);
router.post('/auth/login', authLimiter, validate(loginSchema), controller.login);

// Protected profile endpoints use only the verified Supabase identity.
// A user ID is never accepted from request input.
router.get('/profile', authMiddleware, controller.getProfile);
router.patch('/profile', authMiddleware, validate(updateProfileSchema), controller.updateProfile);

module.exports = router;
