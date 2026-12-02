'use strict';

const service = require('./service');

async function create(req, res) {
  return res.status(201).json({ data: await service.create(req.user.id, req.body) });
}
async function list(req, res) {
  return res.status(200).json(await service.list(req.user.id, req.validatedQuery));
}
async function getById(req, res) {
  return res.status(200).json({ data: await service.getById(req.user.id, req.params.id) });
}

module.exports = { create, list, getById };
