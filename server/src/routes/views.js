'use strict';

const express = require('express');

const router = express.Router();

router.get('/', (_req, res) => {
  res.status(200).render('layouts/main', {
    title: 'DevTrellis — Grow as a developer',
    page: 'pages/home-content',
    user: null,
    flash: [],
  });
});

module.exports = router;
