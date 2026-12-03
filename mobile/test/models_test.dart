import 'package:flutter_test/flutter_test.dart';
import 'package:devtrellis/core/models/models.dart';

void main() {
  test('learning path parses enrolment and challenge count', () {
    final path = LearningPath.fromJson({
      'id': 'path-1',
      'title': 'JavaScript foundations',
      'technology': 'javascript',
      'difficulty': 'beginner',
      'enrolled': true,
      'challengeCount': 5,
    });
    expect(path.enrolled, isTrue);
    expect(path.challengeCount, 5);
  });

  test('submission preserves diagnostic limitation and independent statuses', () {
    final submission = Submission.fromJson({
      'id': 'submission-1',
      'challengeId': 'challenge-1',
      'diagnosticStatus': 'clean',
      'challengeStatus': 'needs_improvement',
      'diagnostic': {
        'diagnosticStatus': 'clean',
        'explanation': 'No known patterns matched.',
        'diagnosticLimitation': 'This does not prove correctness.',
      },
    });
    expect(submission.diagnosticStatus, 'clean');
    expect(submission.challengeStatus, 'needs_improvement');
    expect(submission.diagnostic.limitation, 'This does not prove correctness.');
  });

  test('analytics labels skill values as estimates', () {
    final overview = AnalyticsOverview.fromJson({
      'skillProgress': [
        {'skillName': 'JavaScript', 'estimatedProgress': 0.6, 'label': 'Estimated progress.'}
      ]
    });
    expect(overview.skillProgress.single['estimatedProgress'], 0.6);
    expect(overview.skillProgress.single['label'], 'Estimated progress.');
  });
}
