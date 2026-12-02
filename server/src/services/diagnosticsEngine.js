'use strict';

/**
 * Five-stage static diagnostics pipeline.
 * Submitted source is treated strictly as text; this module never executes it.
 */
const genericRules = require('../modules/diagnostics/rules/generic');
const javascriptRules = require('../modules/diagnostics/rules/javascript');
const pythonRules = require('../modules/diagnostics/rules/python');
const dartRules = require('../modules/diagnostics/rules/dart');
const { createAIProvider } = require('./aiProvider');

const DIAGNOSTIC_LIMITATION = 'This analysis detects known error patterns in the submitted text. It does not execute your code or verify that it produces correct results.';
const SEVERITY_RANK = { critical: 4, error: 3, warning: 2, info: 1 };
const LANGUAGE_ALIASES = { js: 'javascript', node: 'javascript', nodejs: 'javascript', py: 'python', python3: 'python', flutter: 'dart' };
const DEFAULT_RULES = { javascript: javascriptRules, python: pythonRules, dart: dartRules };

function normalizeLanguage(language) {
  const normalized = String(language || 'generic').trim().toLowerCase();
  return LANGUAGE_ALIASES[normalized] || normalized;
}

function parseStackTrace(stackTrace = '') {
  if (typeof stackTrace !== 'string' || !stackTrace.trim()) return [];
  const frames = [];
  for (const line of stackTrace.split(/\r?\n/)) {
    let match = line.match(/^\s*at\s+(.*?)\s+\((.+?):(\d+):(\d+)\)\s*$/);
    if (match) {
      frames.push({ fn: match[1] || '<anonymous>', file: match[2], line: Number(match[3]) });
      continue;
    }
    match = line.match(/^\s*at\s+(.+?):(\d+):(\d+)\s*$/);
    if (match) {
      frames.push({ fn: '<anonymous>', file: match[1], line: Number(match[2]) });
      continue;
    }
    match = line.match(/^\s*File "(.+?)", line (\d+)(?:, in (.+))?\s*$/);
    if (match) {
      frames.push({ fn: match[3] || '<module>', file: match[1], line: Number(match[2]) });
      continue;
    }
    match = line.match(/^\s*#\d+\s+(.+?)\s+\((.+?):(\d+):(\d+)\)\s*$/);
    if (match) frames.push({ fn: match[1] || '<anonymous>', file: match[2], line: Number(match[3]) });
  }
  return frames;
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
    diagnosticLimitation: DIAGNOSTIC_LIMITATION,
  };
}

function buildRuleResult(input, rules) {
  const matched = [];
  for (const item of rules) {
    try {
      if (item.match(input)) matched.push(item);
    } catch {
      // A malformed individual rule must not abort remaining diagnostics.
    }
  }
  matched.sort((a, b) => (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0));
  const first = matched[0];
  return {
    diagnostic_status: matched.length ? 'issues_found' : 'clean',
    error_category: first?.category || 'none',
    severity: first?.severity || 'info',
    explanation: first
      ? matched.map((item) => item.explanation).filter(Boolean).join(' ')
      : 'No known error patterns were detected in the submitted code.',
    suggested_fix: first?.suggestedFix || '',
    corrective_example: first?.correctiveExample || null,
    matched_rules: matched.map((item) => ({ ruleId: item.id, category: item.category, severity: item.severity })),
  };
}

function createDiagnosticsEngine(options = {}) {
  const rulesByLanguage = options.rulesByLanguage || DEFAULT_RULES;
  const generic = options.genericRules || genericRules;
  const aiProvider = options.aiProvider || createAIProvider();
  const aiTimeoutMs = Number.isFinite(options.aiTimeoutMs) ? options.aiTimeoutMs : 10000;

  async function enhanceWithAI(ruleResult, input) {
    if (!aiProvider || typeof aiProvider.complete !== 'function') return null;
    const prompt = JSON.stringify({
      task: 'Supplement the existing static diagnostic explanation. Do not claim the code was executed.',
      language: input.language || 'generic',
      errorMessage: input.errorMessage || '',
      code: String(input.code || '').slice(0, 2000),
      matchedRules: ruleResult.matched_rules,
      currentExplanation: ruleResult.explanation,
      responseShape: { enhancedExplanation: 'string', additionalSuggestion: 'string' },
    });
    let timeout;
    try {
      const response = await Promise.race([
        aiProvider.complete(prompt, { timeoutMs: aiTimeoutMs }),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('AI enhancement timed out')), aiTimeoutMs);
        }),
      ]);
      if (!response || typeof response !== 'object') return null;
      const enhancedExplanation = typeof response.enhancedExplanation === 'string' ? response.enhancedExplanation.trim() : '';
      const additionalSuggestion = typeof response.additionalSuggestion === 'string' ? response.additionalSuggestion.trim() : '';
      if (!enhancedExplanation && !additionalSuggestion) return null;
      return { enhancedExplanation, additionalSuggestion };
    } catch {
      return null;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  async function analyze(input = {}) {
    try {
      if (!input || typeof input !== 'object' || Array.isArray(input)) return failedResult();

      // Stage 1 — pure pattern matching against supplied text.
      const language = normalizeLanguage(input.language);
      // Language-specific rules take precedence over generic rules when severity ties.
      // Stable sorting still ranks higher-severity matches first.
      const rules = [...(rulesByLanguage[language] || []), ...generic];
      const ruleResult = buildRuleResult(input, rules);

      // Stage 2 — parse stack frames without evaluating source.
      const parsedFrames = parseStackTrace(input.stackTrace || '');

      // Stage 3 — rule result is authoritative for status and matched rules.
      const base = { ...ruleResult, parsed_frames: parsedFrames };

      // Stage 4 — optional AI enhancement. Provider errors/timeouts are non-fatal.
      const aiResult = await enhanceWithAI(ruleResult, input);

      // Stage 5 — merge explanatory text only; status/rules/frames remain unchanged.
      const explanationParts = [base.explanation];
      if (aiResult?.enhancedExplanation) explanationParts.push(aiResult.enhancedExplanation);
      if (aiResult?.additionalSuggestion) explanationParts.push('Additional suggestion: ' + aiResult.additionalSuggestion);

      return {
        ...base,
        explanation: explanationParts.join('\n\n'),
        confidence: aiResult ? 'ai' : 'rule',
        diagnosticLimitation: DIAGNOSTIC_LIMITATION,
      };
    } catch {
      return failedResult();
    }
  }

  return { analyze };
}

const defaultEngine = createDiagnosticsEngine();
module.exports = {
  analyze: defaultEngine.analyze,
  createDiagnosticsEngine,
  parseStackTrace,
  DIAGNOSTIC_LIMITATION,
  normalizeLanguage,
};
