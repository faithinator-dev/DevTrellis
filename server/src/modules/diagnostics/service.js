'use strict';

const supabase = require('../../config/supabase');
const diagnosticsEngine = require('../../services/diagnosticsEngine');
const skillService = require('../../services/skillService');
const { AppError } = require('../../middleware/errorHandler');

const VALID_STATUSES = new Set(['clean', 'issues_found', 'analysis_failed']);
const DIAGNOSTIC_COLUMNS = [
  'id', 'diagnostic_status', 'language', 'error_category', 'severity',
  'explanation', 'suggested_fix', 'corrective_example', 'matched_rules',
  'parsed_frames', 'confidence', 'created_at',
].join(', ');

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function failedResult() {
  return {
    diagnostic_status: 'analysis_failed',
    error_category: 'unknown',
    severity: 'info',
    explanation: 'The diagnostic engine could not complete analysis.',
    suggested_fix: '',
    corrective_example: null,
    matched_rules: [],
    parsed_frames: [],
    confidence: 'rule',
    diagnosticLimitation: diagnosticsEngine.DIAGNOSTIC_LIMITATION,
  };
}

function mapDiagnostic(row) {
  return {
    id: row.id,
    diagnosticStatus: row.diagnostic_status,
    language: row.language,
    errorCategory: row.error_category,
    severity: row.severity,
    explanation: row.explanation,
    suggestedFix: row.suggested_fix,
    correctiveExample: row.corrective_example,
    matchedRules: row.matched_rules || [],
    parsedFrames: row.parsed_frames || [],
    confidence: row.confidence || 'rule',
    diagnosticLimitation: diagnosticsEngine.DIAGNOSTIC_LIMITATION,
    createdAt: row.created_at,
  };
}

function createDiagnosticsService({
  client,
  engine = diagnosticsEngine,
  skills = skillService,
} = {}) {
  if (typeof client?.from !== 'function') {
    throw new TypeError('A Supabase client is required');
  }

  async function analyze(userId, input) {
    const language = input.language.trim().toLowerCase();
    let result;

    try {
      result = await engine.analyze({
        language,
        code: input.code || '',
        errorMessage: input.errorMessage || '',
        stackTrace: input.stackTrace || '',
      });
    } catch {
      result = failedResult();
    }

    if (!VALID_STATUSES.has(result?.diagnostic_status)) {
      result = failedResult();
    }

    const payload = {
      user_id: userId,
      submission_id: null,
      language,
      input_code: input.code || null,
      input_error: input.errorMessage || null,
      input_stack_trace: input.stackTrace || null,
      diagnostic_status: result.diagnostic_status,
      error_category: result.error_category || 'unknown',
      severity: result.severity || 'info',
      explanation: result.explanation || '',
      suggested_fix: result.suggested_fix || '',
      corrective_example: result.corrective_example || null,
      matched_rules: result.matched_rules || [],
      parsed_frames: result.parsed_frames || [],
      confidence: result.confidence === 'ai' ? 'ai' : 'rule',
    };

    const { data: row, error } = await client.from('diagnostics')
      .insert(payload)
      .select(DIAGNOSTIC_COLUMNS)
      .single();

    if (error || !row) {
      throw dependencyError('Unable to save diagnostic results.');
    }

    // Skill progress is supplementary. A scoring failure must not discard a
    // diagnostic result that has already been persisted successfully.
    let skillUpdate = null;
    try {
      const score = typeof skills.resultScore === 'function'
        ? skills.resultScore(result.diagnostic_status)
        : result.diagnostic_status;
      skillUpdate = await skills.updateScore(userId, language, score);
    } catch {
      skillUpdate = null;
    }

    return { ...mapDiagnostic(row), skillUpdate };
  }

  async function history(userId, filters) {
    const { page, limit, language, diagnosticStatus } = filters;
    const offset = (page - 1) * limit;
    let query = client.from('diagnostics')
      .select(DIAGNOSTIC_COLUMNS, { count: 'exact' })
      .eq('user_id', userId);

    if (language) query = query.eq('language', language.toLowerCase());
    if (diagnosticStatus) query = query.eq('diagnostic_status', diagnosticStatus);

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw dependencyError('Unable to retrieve diagnostic history right now.');
    }

    const rows = data || [];
    return {
      data: rows.map(mapDiagnostic),
      meta: {
        total: count ?? 0,
        page,
        limit,
        hasNext: offset + rows.length < (count ?? 0),
      },
    };
  }

  return { analyze, history };
}

const service = createDiagnosticsService({ client: supabase });
module.exports = { ...service, createDiagnosticsService, mapDiagnostic, DIAGNOSTIC_COLUMNS };
