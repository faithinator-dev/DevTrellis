'use strict';

const supabase = require('../../config/supabase');
const {
  AppError,
  NotFoundError,
  ConflictError,
} = require('../../middleware/errorHandler');

const PATH_COLUMNS = [
  'id',
  'title',
  'description',
  'technology',
  'difficulty',
  'objectives',
  'order_index',
  'challenges(count)',
].join(', ');

const CHALLENGE_COLUMNS = [
  'id',
  'title',
  'difficulty',
  'order_index',
].join(', ');

function dependencyError(message) {
  return new AppError(message, 'DEPENDENCY_ERROR', 502);
}

function mapPath(row, enrolled) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    technology: row.technology,
    difficulty: row.difficulty,
    objectives: row.objectives || [],
    challengeCount: row.challenges?.[0]?.count ?? 0,
    enrolled,
  };
}

function createLearningService(client) {
  if (typeof client?.from !== 'function') {
    throw new TypeError('A Supabase client with Database methods is required');
  }

  async function listLearningPaths(userId, filters) {
    const { page, limit, technology, difficulty } = filters;
    const offset = (page - 1) * limit;

    let pathQuery = client.from('learning_paths')
      .select(PATH_COLUMNS, { count: 'exact' })
      .eq('is_published', true);

    if (technology) pathQuery = pathQuery.eq('technology', technology.toLowerCase());
    if (difficulty) pathQuery = pathQuery.eq('difficulty', difficulty);

    const { data: paths, error, count } = await pathQuery
      .order('order_index', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw dependencyError('Unable to retrieve learning paths right now.');

    const rows = paths || [];
    let enrolledIds = new Set();

    if (rows.length > 0) {
      const { data: enrolments, error: enrolmentError } = await client.from('enrolments')
        .select('learning_path_id')
        .eq('user_id', userId)
        .in('learning_path_id', rows.map((path) => path.id));

      if (enrolmentError) throw dependencyError('Unable to retrieve enrolment status right now.');
      enrolledIds = new Set((enrolments || []).map((row) => row.learning_path_id));
    }

    return {
      data: rows.map((path) => mapPath(path, enrolledIds.has(path.id))),
      meta: {
        total: count ?? 0,
        page,
        limit,
        hasNext: offset + rows.length < (count ?? 0),
      },
    };
  }

  async function getLearningPath(userId, pathId) {
    const { data: path, error } = await client.from('learning_paths')
      .select('id, title, description, technology, difficulty, objectives, order_index')
      .eq('id', pathId)
      .eq('is_published', true)
      .maybeSingle();

    if (error) throw dependencyError('Unable to retrieve the learning path right now.');
    if (!path) throw new NotFoundError('Learning path not found.');

    const [challengeResult, enrolmentResult] = await Promise.all([
      client.from('challenges')
        .select(CHALLENGE_COLUMNS)
        .eq('learning_path_id', pathId)
        .eq('is_published', true)
        .order('order_index', { ascending: true }),
      client.from('enrolments')
        .select('id')
        .eq('user_id', userId)
        .eq('learning_path_id', pathId)
        .maybeSingle(),
    ]);

    if (challengeResult.error) {
      throw dependencyError('Unable to retrieve the challenges for this learning path.');
    }
    if (enrolmentResult.error) {
      throw dependencyError('Unable to retrieve enrolment status right now.');
    }

    const challenges = (challengeResult.data || []).map((challenge) => ({
      id: challenge.id,
      title: challenge.title,
      difficulty: challenge.difficulty,
      orderIndex: challenge.order_index,
    }));

    return {
      id: path.id,
      title: path.title,
      description: path.description,
      technology: path.technology,
      difficulty: path.difficulty,
      objectives: path.objectives || [],
      challengeCount: challenges.length,
      enrolled: Boolean(enrolmentResult.data),
      challenges,
    };
  }

  async function enrol(userId, pathId) {
    const { data: path, error: pathError } = await client.from('learning_paths')
      .select('id')
      .eq('id', pathId)
      .eq('is_published', true)
      .maybeSingle();

    if (pathError) throw dependencyError('Unable to verify the learning path right now.');
    if (!path) throw new NotFoundError('Learning path not found.');

    const { data, error } = await client.from('enrolments')
      .insert({ user_id: userId, learning_path_id: pathId })
      .select('id, learning_path_id, enrolled_at')
      .single();

    if (error) {
      if (error.code === '23505' || error.code === 'unique_violation') {
        throw new ConflictError('You are already enrolled in this learning path.');
      }
      if (error.code === '23503') throw new NotFoundError('Learning path not found.');
      throw dependencyError('Unable to enrol in this learning path right now.');
    }

    return {
      enrolmentId: data.id,
      learningPathId: data.learning_path_id,
      enrolledAt: data.enrolled_at,
    };
  }

  async function withdraw(userId, pathId) {
    const { error } = await client.from('enrolments')
      .delete()
      .eq('user_id', userId)
      .eq('learning_path_id', pathId);

    if (error) throw dependencyError('Unable to withdraw from this learning path right now.');
  }

  return { listLearningPaths, getLearningPath, enrol, withdraw };
}

const service = createLearningService(supabase);
module.exports = { ...service, createLearningService, mapPath };
