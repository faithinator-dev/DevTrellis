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
router.get('/learning-paths', (_req, res) => renderPage('pages/learning-paths', 'Learning paths — DevTrellis', res));
router.get('/learning-paths/:id', (_req, res) => renderPage('pages/learning-path-detail', 'Learning path — DevTrellis', res));
router.get('/challenges/:id', (_req, res) => renderPage('pages/challenge-detail', 'Challenge — DevTrellis', res));
router.get('/submission-result', (_req, res) => renderPage('pages/submission-result', 'Submission result — DevTrellis', res));
router.get('/debug', (_req, res) => renderPage('pages/debug', 'Debugging workspace — DevTrellis', res));
router.get('/diagnostic-history', (_req, res) => renderPage('pages/diagnostic-history', 'Diagnostic history — DevTrellis', res));
router.get('/review', (_req, res) => renderPage('pages/review', 'Code review — DevTrellis', res));
router.get('/progress', (_req, res) => renderPage('pages/progress', 'Challenge progress — DevTrellis', res));
router.get('/analytics', (_req, res) => renderPage('pages/analytics', 'Analytics — DevTrellis', res));

module.exports = router;
