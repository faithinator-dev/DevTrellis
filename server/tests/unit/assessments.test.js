'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { gradeQuiz } = require('../../src/modules/assessments/grading');
const { submitQuizSchema } = require('../../src/modules/assessments/schema');

const questions = Array.from({ length: 5 }, (_, index) => ({
  id: 'question-' + (index + 1),
  correct_option: index % 4,
  explanation: 'Explanation ' + (index + 1),
}));

test('quiz grading passes at or above the 70 percent threshold', () => {
  const answers = Object.fromEntries(questions.map((question) => [question.id, question.correct_option]));
  const result = gradeQuiz(questions, answers, 70);
  assert.equal(result.score, 100);
  assert.equal(result.passed, true);
  assert.equal(result.correctCount, 5);
});

test('quiz grading fails below the 70 percent threshold', () => {
  const answers = Object.fromEntries(questions.map((question, index) => [question.id, index < 3 ? question.correct_option : (question.correct_option + 1) % 4]));
  const result = gradeQuiz(questions, answers, 70);
  assert.equal(result.score, 60);
  assert.equal(result.passed, false);
});

test('quiz grading accepts exactly 70 percent', () => {
  const tenQuestions = Array.from({ length: 10 }, (_, index) => ({ id: 'q' + index, correct_option: index % 4, explanation: '' }));
  const answers = Object.fromEntries(tenQuestions.map((question, index) => [question.id, index < 7 ? question.correct_option : (question.correct_option + 1) % 4]));
  const result = gradeQuiz(tenQuestions, answers, 70);
  assert.equal(result.score, 70);
  assert.equal(result.passed, true);
});

test('quiz submission schema accepts indexed answers and rejects invalid option indexes', () => {
  assert.equal(submitQuizSchema.safeParse({ answers: { 'question-1': 2 } }).success, true);
  assert.equal(submitQuizSchema.safeParse({ answers: { 'question-1': 4 } }).success, false);
  assert.equal(submitQuizSchema.safeParse({ answers: {} }).success, false);
});
