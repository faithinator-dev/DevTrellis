'use strict';

const diagnosticsService = require('./service');

async function analyze(req, res) {
  const result = await diagnosticsService.analyze(req.user.id, req.body);
  return res.status(201).json({ data: result });
}

async function history(req, res) {
  const result = await diagnosticsService.history(req.user.id, req.validatedQuery);
  return res.status(200).json(result);
}

module.exports = { analyze, history };
