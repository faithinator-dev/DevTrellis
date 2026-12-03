'use strict';

const { AppError } = require('../../middleware/errorHandler');
const { skillForCategory } = require('./categorySkillMap');

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function utcDay(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function calculateStreak(submissions, now = new Date()) {
  const days = new Set((submissions || []).filter((row) => row.created_at).map((row) => utcDay(row.created_at)));
  let cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!days.has(cursor.toISOString().slice(0, 10))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function createAnalyticsService({ client, clock = () => new Date() } = {}) {
  if (typeof client?.from !== 'function') throw new TypeError('A Supabase client is required');

  async function overview(userId) {
    const [progressResult, submissionResult, skillResult, diagnosticResult] = await Promise.all([
      client.from('progress').select('challenge_id, completion_status, completed_at').eq('user_id', userId),
      client.from('submissions').select('created_at, challenge_status', { count: 'exact' }).eq('user_id', userId).order('created_at', { ascending: false }).limit(5000),
      client.from('skill_records').select('skill_name, proficiency_score, sample_count').eq('user_id', userId),
      client.from('diagnostics').select('error_category').eq('user_id', userId).limit(5000),
    ]);
    if (progressResult.error || submissionResult.error || skillResult.error || diagnosticResult.error) {
      throw dependencyError('Unable to retrieve analytics right now.');
    }

    const progress = progressResult.data || [];
    const submissions = submissionResult.data || [];
    const skills = skillResult.data || [];
    const categories = new Map();
    for (const row of diagnosticResult.data || []) {
      const key = row.error_category || 'unknown';
      categories.set(key, (categories.get(key) || 0) + 1);
    }
    const topErrorCategories = [...categories.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, count]) => ({ category, count, relatedSkill: skillForCategory(category) }));

    const skillProgress = skills.map((row) => ({
      skillName: ({ 'javascript fundamentals': 'JavaScript Fundamentals', 'javascript async & apis': 'JavaScript Async & APIs', 'python fundamentals': 'Python Fundamentals', 'html & css foundations': 'HTML & CSS Foundations', 'node.js & express fundamentals': 'Node.js & Express Fundamentals' })[row.skill_name] || row.skill_name,
      estimatedProgress: Number(row.proficiency_score),
      sampleCount: row.sample_count,
      label: 'Estimated progress — not a measurement of ability.',
    }));

    return {
      totalCompletedChallenges: new Set(progress.filter((row) => row.completion_status === 'completed').map((row) => row.challenge_id)).size,
      totalSubmissions: submissionResult.count ?? submissions.length,
      streak: calculateStreak(submissions, clock()),
      skillProgress,
      topErrorCategories,
      recommendation: topErrorCategories.length
        ? `Review ${topErrorCategories[0].relatedSkill} based on your most frequent diagnostic category.`
        : 'Complete a challenge or run a diagnostic to build your progress history.',
    };
  }

  async function progress(userId, filters) {
    const { page, limit, completionStatus } = filters;
    const offset = (page - 1) * limit;
    let query = client.from('progress')
      .select('id, challenge_id, completion_status, diagnostic_status, best_submission_id, completed_at, updated_at, challenge:challenges(title, technology, difficulty)', { count: 'exact' })
      .eq('user_id', userId);
    if (completionStatus) query = query.eq('completion_status', completionStatus);
    const { data, error, count } = await query.order('updated_at', { ascending: false }).range(offset, offset + limit - 1);
    if (error) throw dependencyError('Unable to retrieve progress right now.');
    const rows = data || [];
    return {
      data: rows.map((row) => ({
        id: row.id,
        challengeId: row.challenge_id,
        challengeTitle: row.challenge?.title || null,
        technology: row.challenge?.technology || null,
        difficulty: row.challenge?.difficulty || null,
        completionStatus: row.completion_status,
        diagnosticStatus: row.diagnostic_status || null,
        bestSubmissionId: row.best_submission_id,
        completedAt: row.completed_at,
        updatedAt: row.updated_at,
      })),
      meta: { total: count ?? 0, page, limit, hasNext: offset + rows.length < (count ?? 0) },
    };
  }

  return { overview, progress };
}

// Load the environment-backed Supabase client only when a production route
// invokes the default service. This keeps pure utility imports side-effect-free
// and allows unit tests to exercise calculateStreak without production config.
let defaultService;

function getDefaultService() {
  if (!defaultService) {
    const supabase = require('../../config/supabase');
    defaultService = createAnalyticsService({ client: supabase });
  }
  return defaultService;
}

module.exports = {
  createAnalyticsService,
  calculateStreak,
  overview: (...args) => getDefaultService().overview(...args),
  progress: (...args) => getDefaultService().progress(...args),
};
