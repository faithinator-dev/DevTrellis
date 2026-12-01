'use strict';

const challengesService = require('./service');

async function listChallenges(req, res) {
  const result = await challengesService.listChallenges(req.user.id, req.validatedQuery);
  return res.status(200).json({ data: result.data, meta: result.meta });
}

async function getChallenge(req, res) {
  const result = await challengesService.getChallenge(req.user.id, req.params.id);
  return res.status(200).json({ data: result });
}

module.exports = { listChallenges, getChallenge };
