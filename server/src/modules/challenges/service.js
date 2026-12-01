'use strict';

const supabase = require('../../config/supabase');
const { AppError, NotFoundError } = require('../../middleware/errorHandler');

const LIST_COLUMNS = [
  'id',
  'learning_path_id',
  'title',
  'difficulty',
  'technology',
  'order_index',
].join(', ');

const DETAIL_COLUMNS = [
  'id',
  'learning_path_id',
  'title',
  'description',
  'difficulty',
  'technology',
  'requirements',
  'example_inputs',
  'expected_outputs',
  'hints',
  'order_index',
].join(', ');

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function mapChallenge(row, completionStatus = 'needs_improvement') {
  return {
    id: row.id,
    learningPathId: row.learning_path_id,
    title: row.title,
    difficulty: row.difficulty,
    technology: row.technology,
    orderIndex: row.order_index,
    completionStatus,
  };
}

function createChallengesService(client) {
  if (typeof client?.from !== 'function') {
    throw new TypeError('A Supabase client with Database methods is required');
  }

  async function getProgressStatuses(userId, challengeIds) {
    if (challengeIds.length === 0) return new Map();

    const { data, error } = await client.from('progress')
      .select('challenge_id, completion_status')
      .eq('user_id', userId)
      .in('challenge_id', challengeIds);

    if (error) throw dependencyError('Unable to retrieve challenge progress right now.');

    return new Map((data || []).map((row) => [
      row.challenge_id,
      row.completion_status,
    ]));
  }

  async function listChallenges(userId, filters) {
    const { page, limit, learningPathId, difficulty, technology } = filters;
    const offset = (page - 1) * limit;

    let query = client.from('challenges')
      .select(LIST_COLUMNS, { count: 'exact' })
      .eq('is_published', true);

    if (learningPathId) query = query.eq('learning_path_id', learningPathId);
    if (difficulty) query = query.eq('difficulty', difficulty);
    if (technology) query = query.eq('technology', technology.toLowerCase());

    const { data, error, count } = await query
      .order('order_index', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw dependencyError('Unable to retrieve challenges right now.');

    const rows = data || [];
    const statuses = await getProgressStatuses(userId, rows.map((row) => row.id));

    return {
      data: rows.map((row) => mapChallenge(
        row,
        statuses.get(row.id) || 'needs_improvement',
      )),
      meta: {
        total: count ?? 0,
        page,
        limit,
        hasNext: offset + rows.length < (count ?? 0),
      },
    };
  }

  async function getChallenge(userId, challengeId) {
    const { data: row, error } = await client.from('challenges')
      .select(DETAIL_COLUMNS)
      .eq('id', challengeId)
      .eq('is_published', true)
      .maybeSingle();

    if (error) throw dependencyError('Unable to retrieve this challenge right now.');
    if (!row) throw new NotFoundError('Challenge not found.');

    const statuses = await getProgressStatuses(userId, [row.id]);
    return {
      ...mapChallenge(row, statuses.get(row.id) || 'needs_improvement'),
      description: row.description,
      requirements: row.requirements || [],
      exampleInputs: row.example_inputs || [],
      expectedOutputs: row.expected_outputs || [],
      hints: row.hints || [],
    };
  }

  return { listChallenges, getChallenge };
}

const service = createChallengesService(supabase);
module.exports = { ...service, createChallengesService, mapChallenge };
