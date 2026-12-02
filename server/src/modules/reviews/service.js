'use strict';

const supabase = require('../../config/supabase');
const aiProvider = require('../../services/aiProvider').createAIProvider();
const { AppError, ForbiddenError, NotFoundError } = require('../../middleware/errorHandler');
const { buildReview } = require('./rules');

const COLUMNS = 'id, user_id, language, source_code, readability_notes, detected_patterns, maintainability_notes, security_warnings, improvement_suggestions, confidence, created_at';

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function mapReview(row, includeSource = false) {
  const result = {
    id: row.id,
    language: row.language,
    readabilityNotes: row.readability_notes || [],
    detectedPatterns: row.detected_patterns || [],
    maintainabilityNotes: row.maintainability_notes || [],
    securityWarnings: row.security_warnings || [],
    improvementSuggestions: row.improvement_suggestions || [],
    confidence: row.confidence || 'rule',
    createdAt: row.created_at,
  };
  if (includeSource) result.sourceCode = row.source_code;
  return result;
}

function createReviewService({ client, provider = aiProvider } = {}) {
  if (typeof client?.from !== 'function') throw new TypeError('A Supabase client is required');

  async function create(userId, input) {
    const language = input.language.trim().toLowerCase();
    const review = buildReview(input.sourceCode);
    let confidence = 'rule';

    try {
      const enhancement = await provider.complete(
        JSON.stringify({ task: 'Review this code and provide concise additional improvement advice.', language, code: input.sourceCode.slice(0, 2000), findings: review.improvementSuggestions.slice(0, 20) }),
      );
      const extra = [enhancement.enhancedExplanation, enhancement.additionalSuggestion]
        .filter((value) => typeof value === 'string' && value.trim())
        .map((message) => ({ message: message.trim(), source: 'ai' }));
      review.improvementSuggestions.push(...extra);
      confidence = extra.length ? 'ai' : 'rule';
    } catch {
      // Static review remains complete when AI is disabled or unavailable.
    }

    const payload = {
      user_id: userId,
      language,
      source_code: input.sourceCode,
      readability_notes: review.readabilityNotes,
      detected_patterns: review.detectedPatterns,
      maintainability_notes: review.maintainabilityNotes,
      security_warnings: review.securityWarnings,
      improvement_suggestions: review.improvementSuggestions,
      confidence,
    };
    const { data, error } = await client.from('code_reviews').insert(payload).select(COLUMNS).single();
    if (error || !data) throw dependencyError('Unable to save the code review.');
    return mapReview(data);
  }

  async function list(userId, filters) {
    const { page, limit, language } = filters;
    const offset = (page - 1) * limit;
    let query = client.from('code_reviews')
      .select('id, language, readability_notes, detected_patterns, maintainability_notes, security_warnings, improvement_suggestions, confidence, created_at', { count: 'exact' })
      .eq('user_id', userId);
    if (language) query = query.eq('language', language.toLowerCase());
    const { data, error, count } = await query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    if (error) throw dependencyError('Unable to retrieve code reviews.');
    const rows = data || [];
    return {
      data: rows.map(mapReview),
      meta: { total: count ?? 0, page, limit, hasNext: offset + rows.length < (count ?? 0) },
    };
  }

  async function getById(userId, id) {
    const { data, error } = await client.from('code_reviews').select(COLUMNS).eq('id', id).maybeSingle();
    if (error) throw dependencyError('Unable to retrieve this code review.');
    if (!data) throw new NotFoundError('Code review not found.');
    if (data.user_id !== userId) throw new ForbiddenError('You do not have access to this code review.');
    return mapReview(data, true);
  }

  return { create, list, getById };
}

const service = createReviewService({ client: supabase });
module.exports = { ...service, createReviewService, mapReview };
