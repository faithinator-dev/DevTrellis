'use strict';

const express = require('express');
const router = express.Router();

function renderPage(page, title, res) {
  return res.status(200).render('layouts/main', { title, page, user: null, flash: [] });
}

router.get('/', (_req, res) => renderPage('pages/home-content', 'DevTrellis — Grow as a developer', res));
router.get('/login', (_req, res) => renderPage('pages/login', 'Sign in — DevTrellis', res));
router.get('/register', (_req, res) => renderPage('pages/register', 'Create account — DevTrellis', res));
router.get('/forgot-password', (_req, res) => renderPage('pages/forgot-password', 'Reset password — DevTrellis', res));
router.get('/reset-password', (_req, res) => renderPage('pages/reset-password', 'Choose a new password — DevTrellis', res));
router.get('/auth/callback', (_req, res) => renderPage('pages/auth-callback', 'Signing in — DevTrellis', res));
router.get('/dashboard', (_req, res) => renderPage('pages/dashboard', 'Dashboard — DevTrellis', res));
router.get('/profile', (_req, res) => renderPage('pages/profile', 'Your profile — DevTrellis', res));

module.exports = router;
