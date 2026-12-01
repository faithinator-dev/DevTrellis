'use strict';

const authService = require('./service');

async function register(req, res) {
  const result = await authService.register(req.body);
  return res.status(201).json({ data: result });
}

async function login(req, res) {
  const result = await authService.login(req.body);
  return res.status(200).json({ data: result });
}

async function getProfile(req, res) {
  const profile = await authService.getProfile(req.user.id);
  return res.status(200).json({ data: profile });
}

async function updateProfile(req, res) {
  const profile = await authService.updateProfile(req.user.id, req.body);
  return res.status(200).json({ data: profile });
}

module.exports = { register, login, getProfile, updateProfile };
