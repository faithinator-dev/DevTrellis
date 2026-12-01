'use strict';

const submissionsService = require('./submission-service');

async function createSubmission(req, res) {
  const result = await submissionsService.createSubmission(req.user.id, req.body);
  const { skillUpdate, ...data } = result;
  return res.status(201).json({ data });
}

async function listSubmissions(req, res) {
  const result = await submissionsService.listSubmissions(req.user.id, req.validatedQuery);
  return res.status(200).json(result);
}

async function getSubmission(req, res) {
  const result = await submissionsService.getSubmission(req.user.id, req.params.id);
  return res.status(200).json({ data: result });
}

async function markSubmissionComplete(req, res) {
  const result = await submissionsService.markComplete(req.user.id, req.params.id);
  return res.status(200).json({ data: result });
}

module.exports = { createSubmission, listSubmissions, getSubmission, markSubmissionComplete };
