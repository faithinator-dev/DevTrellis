'use strict';

const learningService = require('./service');

async function listLearningPaths(req, res) {
  const result = await learningService.listLearningPaths(req.user.id, req.validatedQuery);
  return res.status(200).json({ data: result.data, meta: result.meta });
}

async function getLearningPath(req, res) {
  const result = await learningService.getLearningPath(req.user.id, req.params.id);
  return res.status(200).json({ data: result });
}

async function enrol(req, res) {
  const result = await learningService.enrol(req.user.id, req.params.id);
  return res.status(201).json({ data: result });
}

async function withdraw(req, res) {
  await learningService.withdraw(req.user.id, req.params.id);
  return res.status(204).send();
}

module.exports = { listLearningPaths, getLearningPath, enrol, withdraw };
