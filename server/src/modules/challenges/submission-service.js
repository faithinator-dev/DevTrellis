'use strict';

const supabase = require('../../config/supabase');
const diagnosticsEngine = require('../../services/diagnosticsEngine');
const skillService = require('../../services/skillService');
const {
  AppError, ForbiddenError, NotFoundError,
} = require('../../middleware/errorHandler');

const DIAGNOSTIC_LIMITATION = diagnosticsEngine.DIAGNOSTIC_LIMITATION;
const SUBMISSION_TIMEOUT_MS = 15000;
const DIAGNOSTIC_COLUMNS = [
  'id', 'diagnostic_status', 'error_category', 'severity', 'explanation', 'suggested_fix',
  'corrective_example', 'matched_rules', 'parsed_frames', 'confidence',
].join(', ');

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function mapDiagnostic(row) {
  if (!row) {
    return {
      id: null, errorCategory: 'unknown', severity: 'info',
      explanation: 'Diagnostic analysis did not produce a result.',
      suggestedFix: '', correctiveExample: null, matchedRules: [],
      parsedFrames: [], confidence: 'rule',
      diagnosticLimitation: DIAGNOSTIC_LIMITATION,
    };
  }
  return {
    id: row.id,
    diagnosticStatus: row.diagnostic_status,
    errorCategory: row.error_category,
    severity: row.severity,
    explanation: row.explanation,
    suggestedFix: row.suggested_fix,
    correctiveExample: row.corrective_example,
    matchedRules: row.matched_rules || [],
    parsedFrames: row.parsed_frames || [],
    confidence: row.confidence || 'rule',
    diagnosticLimitation: DIAGNOSTIC_LIMITATION,
  };
}

function mapSubmission(row, diagnostic = null, includeCode = false) {
  const result = {
    id: row.id,
    challengeId: row.challenge_id,
    language: row.language,
    diagnosticStatus: row.diagnostic_status,
    challengeStatus: row.challenge_status,
    diagnostic: mapDiagnostic(diagnostic),
    createdAt: row.created_at,
  };
  if (row.challenge?.title) result.challengeTitle = row.challenge.title;
  if (includeCode) result.sourceCode = row.source_code;
  return result;
}

function createSubmissionService({
  client,
  engine = diagnosticsEngine,
  skills = skillService,
  timeoutMs = SUBMISSION_TIMEOUT_MS,
} = {}) {
  if (typeof client?.from !== 'function') throw new TypeError('A Supabase client is required');

  async function fetchChallenge(challengeId) {
    const { data, error } = await client.from('challenges')
      .select('id, title, technology, is_published')
      .eq('id', challengeId)
      .maybeSingle();
    if (error) throw dependencyError('Unable to verify this challenge right now.');
    if (!data || !data.is_published) throw new NotFoundError('Challenge not found.');
    return data;
  }

  async function persistDiagnostic(userId, submissionId, language, sourceCode, result) {
    const status = result.diagnostic_status;
    const { data, error } = await client.from('diagnostics').insert({
      user_id: userId,
      submission_id: submissionId,
      language,
      diagnostic_status: status,
      input_code: sourceCode,
      input_error: null,
      input_stack_trace: null,
      error_category: result.error_category || 'unknown',
      severity: result.severity || 'info',
      explanation: result.explanation || '',
      suggested_fix: result.suggested_fix || '',
      corrective_example: result.corrective_example || null,
      matched_rules: result.matched_rules || [],
      parsed_frames: result.parsed_frames || [],
      confidence: result.confidence || 'rule',
    }).select(DIAGNOSTIC_COLUMNS).single();

    if (error) throw dependencyError('Unable to save diagnostic results.');
    return { status, diagnostic: data };
  }

  async function createSubmission(userId, input) {
    const challenge = await fetchChallenge(input.challengeId);

    // Persist first so an interrupted analysis still leaves an auditable record.
    const { data: created, error: createError } = await client.from('submissions')
      .insert({
        user_id: userId,
        challenge_id: input.challengeId,
        source_code: input.sourceCode,
        language: input.language.toLowerCase(),
        diagnostic_status: 'analysis_failed',
        challenge_status: 'needs_improvement',
      })
      .select('*')
      .single();

    if (createError) throw dependencyError('Unable to save this submission.');

    let result;
    let timer;
    try {
      result = await Promise.race([
        engine.analyze({
          code: input.sourceCode,
          language: input.language.toLowerCase(),
        }),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve({
            diagnostic_status: 'analysis_failed',
            error_category: 'unknown',
            severity: 'info',
            explanation: 'Analysis exceeded the 15-second request limit. Your code was saved; please try again.',
            suggested_fix: '',
            corrective_example: null,
            matched_rules: [],
            parsed_frames: [],
            confidence: 'rule',
            diagnosticLimitation: DIAGNOSTIC_LIMITATION,
          }), timeoutMs);
        }),
      ]);
    } catch {
      result = {
        diagnostic_status: 'analysis_failed',
        error_category: 'unknown',
        severity: 'info',
        explanation: 'Diagnostic analysis could not be completed. Your code was saved.',
        suggested_fix: '',
        corrective_example: null,
        matched_rules: [],
        parsed_frames: [],
        confidence: 'rule',
        diagnosticLimitation: DIAGNOSTIC_LIMITATION,
      };
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (!['clean', 'issues_found', 'analysis_failed'].includes(result?.diagnostic_status)) {
      result = {
        diagnostic_status: 'analysis_failed',
        error_category: 'unknown',
        severity: 'info',
        explanation: 'Diagnostic analysis returned an invalid result. Your code was saved.',
        suggested_fix: '',
        corrective_example: null,
        matched_rules: [],
        parsed_frames: [],
        confidence: 'rule',
      };
    }

    // Persist engine-owned status; business logic never infers clean/issues_found.
    const diagnosticStatus = result.diagnostic_status;
    const { data: updated, error: updateError } = await client.from('submissions')
      .update({ diagnostic_status: diagnosticStatus })
      .eq('id', created.id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (updateError) throw dependencyError('Submission was saved but its diagnostic status could not be updated.');

    let diagnosticRow = null;
    try {
      const saved = await persistDiagnostic(userId, created.id, input.language.toLowerCase(), input.sourceCode, result);
      diagnosticRow = saved.diagnostic;
    } catch (error) {
      // The analysis result is still returned, but a missing diagnostic row is a dependency failure.
      throw error;
    }

    const { error: progressError } = await client.from('progress').upsert({
      user_id: userId,
      challenge_id: input.challengeId,
      diagnostic_status: diagnosticStatus,
      // Omit completion_status on conflict so a previously explicit completion is preserved.
      best_submission_id: created.id,
    }, { onConflict: 'user_id,challenge_id' });
    if (progressError) throw dependencyError('Submission was saved but progress could not be updated.');

    // A skill-service failure must not discard the already persisted submission.
    let skillUpdate = null;
    try {
      const score = typeof skills.resultScore === 'function' ? skills.resultScore(diagnosticStatus) : diagnosticStatus;
      skillUpdate = await skills.updateScore(userId, challenge.technology || input.language, score);
    } catch {
      skillUpdate = null;
    }

    const mapped = mapSubmission(updated, diagnosticRow);
    return { ...mapped, diagnostic: mapDiagnostic(diagnosticRow), skillUpdate };
  }

  async function listSubmissions(userId, filters) {
    const { page, limit, challengeId, diagnosticStatus, challengeStatus } = filters;
    const offset = (page - 1) * limit;
    let query = client.from('submissions')
      .select('id, challenge_id, language, diagnostic_status, challenge_status, created_at, challenge:challenges(title)', { count: 'exact' })
      .eq('user_id', userId);
    if (challengeId) query = query.eq('challenge_id', challengeId);
    if (diagnosticStatus) query = query.eq('diagnostic_status', diagnosticStatus);
    if (challengeStatus) query = query.eq('challenge_status', challengeStatus);

    const { data, error, count } = await query.order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw dependencyError('Unable to retrieve submissions right now.');

    const rows = data || [];
    return {
      data: rows.map((row) => ({
        id: row.id, challengeId: row.challenge_id,
        challengeTitle: row.challenge?.title || null,
        language: row.language, diagnosticStatus: row.diagnostic_status,
        challengeStatus: row.challenge_status, createdAt: row.created_at,
      })),
      meta: { total: count ?? 0, page, limit, hasNext: offset + rows.length < (count ?? 0) },
    };
  }

  async function getSubmission(userId, submissionId) {
    const { data: row, error } = await client.from('submissions')
      .select('*, challenge:challenges(title), diagnostic:diagnostics(' + DIAGNOSTIC_COLUMNS + ')')
      .eq('id', submissionId)
      .maybeSingle();
    if (error) throw dependencyError('Unable to retrieve this submission right now.');
    if (!row) throw new NotFoundError('Submission not found.');
    if (row.user_id !== userId) throw new ForbiddenError('You do not have access to this submission.');
    const diagnostic = Array.isArray(row.diagnostic) ? row.diagnostic[0] : row.diagnostic;
    return mapSubmission({ ...row, challenge: row.challenge }, diagnostic, true);
  }

  async function markComplete(userId, submissionId) {
    const { data: row, error } = await client.from('submissions')
      .select('id, user_id, challenge_id, challenge_status, diagnostic_status')
      .eq('id', submissionId)
      .maybeSingle();
    if (error) throw dependencyError('Unable to retrieve this submission right now.');
    if (!row) throw new NotFoundError('Submission not found.');
    if (row.user_id !== userId) throw new ForbiddenError('You do not have access to this submission.');

    const { data: updated, error: updateError } = await client.from('submissions')
      .update({ challenge_status: 'completed' })
      .eq('id', submissionId)
      .eq('user_id', userId)
      .select('id, challenge_id, updated_at')
      .single();
    if (updateError) throw dependencyError('Unable to mark this challenge complete.');

    const { error: progressError } = await client.from('progress').upsert({
      user_id: userId,
      challenge_id: row.challenge_id,
      completion_status: 'completed',
      diagnostic_status: row.diagnostic_status,
      best_submission_id: submissionId,
      completed_at: new Date().toISOString(),
    }, { onConflict: 'user_id,challenge_id' });
    if (progressError) throw dependencyError('Submission completed but progress could not be updated.');

    return { id: updated.id, challengeStatus: 'completed', updatedAt: updated.updated_at };
  }

  return { createSubmission, listSubmissions, getSubmission, markComplete };
}

const service = createSubmissionService({ client: supabase });
module.exports = { ...service, createSubmissionService, mapDiagnostic, mapSubmission, SUBMISSION_TIMEOUT_MS };
