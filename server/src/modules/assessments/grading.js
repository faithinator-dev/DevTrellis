'use strict';
function gradeQuiz(questions, answers, passMark = 70) {
  if (!Array.isArray(questions) || questions.length === 0) throw new TypeError('At least one quiz question is required');
  let correctCount = 0;
  const review = questions.map((question) => {
    const selectedOption = answers[question.id];
    const correct = selectedOption === question.correct_option;
    if (correct) correctCount += 1;
    return {
      questionId: question.id,
      selectedOption,
      correctOption: question.correct_option,
      correct,
      explanation: question.explanation,
    };
  });
  const score = Math.round((correctCount / questions.length) * 100);
  return { correctCount, score, passed: score >= passMark, review };
}
module.exports = { gradeQuiz };
