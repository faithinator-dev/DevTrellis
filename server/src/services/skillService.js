'use strict';

const supabase = require('../config/supabase');
const { AppError } = require('../middleware/errorHandler');

function resultScore(diagnosticStatus) {
  if (diagnosticStatus === 'clean') return 1;
  if (diagnosticStatus === 'issues_found') return 0;
  return 0.5;
}

function createSkillService(client) {
  if (typeof client?.from !== 'function') throw new TypeError('A Supabase client is required');

  async function updateScore(userId, skillName, result) {
    const normalizedSkill = String(skillName || 'unknown').trim().toLowerCase();
    const score = typeof result === 'number' ? result : resultScore(result);
    if (!Number.isFinite(score) || score < 0 || score > 1) {
      throw new TypeError('resultScore must be a number between 0 and 1 or a diagnostic status');
    }

    const { data: existing, error: readError } = await client.from('skill_records')
      .select('proficiency_score, sample_count')
      .eq('user_id', userId)
      .eq('skill_name', normalizedSkill)
      .maybeSingle();

    if (readError) throw new AppError('Unable to retrieve skill progress.', 'DEPENDENCY_ERROR', 502);

    const oldScore = existing ? Number(existing.proficiency_score) : 0.5;
    const sampleCount = (existing?.sample_count || 0) + 1;
    const nextScore = Number((oldScore * 0.8 + score * 0.2).toFixed(4));

    const { data, error } = await client.from('skill_records')
      .upsert({
        user_id: userId,
        skill_name: normalizedSkill,
        proficiency_score: nextScore,
        sample_count: sampleCount,
      }, { onConflict: 'user_id,skill_name' })
      .select('skill_name, proficiency_score, sample_count')
      .single();

    if (error) throw new AppError('Unable to update skill progress.', 'DEPENDENCY_ERROR', 502);
    return {
      skillName: data.skill_name,
      estimatedProgress: Number(data.proficiency_score),
      sampleCount: data.sample_count,
    };
  }

  return { updateScore };
}

const service = createSkillService(supabase);
module.exports = { ...service, createSkillService, resultScore };
