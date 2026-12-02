'use strict';

const RULES = [
  { id: 'READ_LONG_FUNCTION', category: 'readability', severity: 'warning', pattern: /function\s+\w+\s*\([^)]*\)\s*\{[\s\S]{500,}?\}/g, message: 'A long function may be doing too many things. Consider extracting focused helpers.' },
  { id: 'READ_DEEP_NESTING', category: 'readability', severity: 'warning', pattern: /(?:if|for|while|switch)\s*\([^)]*\)\s*\{\s*(?:if|for|while|switch)\s*\(/g, message: 'Nested control flow can be difficult to scan. Consider guard clauses or smaller functions.' },
  { id: 'MAINT_MAGIC_NUMBER', category: 'maintainability', severity: 'info', pattern: /(?:===|!==|==|!=|>|<)\s*\d{2,}/g, message: 'Consider naming repeated or domain-specific numeric constants.' },
  { id: 'MAINT_CONSOLE_LOG', category: 'maintainability', severity: 'info', pattern: /console\.(?:log|debug|info)\s*\(/g, message: 'Remove or replace debug logging before production.' },
  { id: 'SEC_EVAL', category: 'security', severity: 'critical', pattern: /\beval\s*\(/g, message: 'Dynamic evaluation can execute attacker-controlled input. Avoid eval and use explicit parsers.' },
  { id: 'SEC_INNER_HTML', category: 'security', severity: 'warning', pattern: /\.innerHTML\s*=/g, message: 'Assigning untrusted content to innerHTML can create XSS. Prefer textContent or safe DOM APIs.' },
  { id: 'SEC_SECRET_LITERAL', category: 'security', severity: 'critical', pattern: /(?:api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{8,}['"]/gi, message: 'A credential-like literal appears in source. Move secrets to a secure environment or secret manager.' },
  { id: 'MAINT_TODO', category: 'maintainability', severity: 'info', pattern: /\bTODO\b/g, message: 'Track or resolve this TODO before considering the work complete.' },
];

function analyzeSource(sourceCode) {
  const findings = [];
  for (const rule of RULES) {
    rule.pattern.lastIndex = 0;
    let match;
    while ((match = rule.pattern.exec(sourceCode)) !== null) {
      const before = sourceCode.slice(0, match.index);
      const line = before.split('\n').length;
      findings.push({
        ruleId: rule.id,
        category: rule.category,
        severity: rule.severity,
        line,
        message: rule.message,
      });
      if (findings.length >= 100) return findings;
      if (match[0].length === 0) rule.pattern.lastIndex += 1;
    }
  }
  return findings.sort((a, b) => a.line - b.line || severityRank(b.severity) - severityRank(a.severity));
}

function severityRank(value) {
  return ({ critical: 4, warning: 3, error: 2, info: 1 })[value] || 0;
}

function buildReview(sourceCode) {
  const findings = analyzeSource(sourceCode);
  return {
    readabilityNotes: findings.filter((item) => item.category === 'readability'),
    detectedPatterns: findings.filter((item) => item.category === 'maintainability'),
    maintainabilityNotes: findings.filter((item) => item.category === 'maintainability'),
    securityWarnings: findings.filter((item) => item.category === 'security'),
    improvementSuggestions: findings.map((item) => ({ message: item.message, line: item.line })),
  };
}

module.exports = { RULES, analyzeSource, buildReview };
