'use strict';

const service = require('./service');

async function overview(req, res) {
  return res.status(200).json({ data: await service.overview(req.user.id) });
}
async function progress(req, res) {
  return res.status(200).json(await service.progress(req.user.id, req.validatedQuery));
}

module.exports = { overview, progress };
