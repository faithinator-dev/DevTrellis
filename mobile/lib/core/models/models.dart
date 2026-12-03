class Profile {
  const Profile({required this.id, required this.email, this.displayName = '', this.username = ''});
  final String id, email, displayName, username;
  factory Profile.fromJson(Map<String, dynamic> json) => Profile(
    id: json['id']?.toString() ?? '',
    email: json['email']?.toString() ?? '',
    displayName: json['displayName']?.toString() ?? '',
    username: json['username']?.toString() ?? '',
  );
}

class LearningPath {
  const LearningPath({required this.id, required this.title, required this.description, required this.technology, required this.difficulty, this.enrolled = false, this.challengeCount = 0});
  final String id, title, description, technology, difficulty;
  final bool enrolled;
  final int challengeCount;
  factory LearningPath.fromJson(Map<String, dynamic> j) => LearningPath(
    id: j['id']?.toString() ?? '',
    title: j['title']?.toString() ?? 'Learning path',
    description: j['description']?.toString() ?? '',
    technology: j['technology']?.toString() ?? '',
    difficulty: j['difficulty']?.toString() ?? '',
    enrolled: j['enrolled'] == true,
    challengeCount: (j['challengeCount'] as num?)?.toInt() ?? 0,
  );
}

class Challenge {
  const Challenge({required this.id, required this.learningPathId, required this.title, required this.description, required this.technology, required this.difficulty, this.requirements = const [], this.exampleInputs = const [], this.expectedOutputs = const [], this.hints = const [], this.completionStatus = 'needs_improvement'});
  final String id, learningPathId, title, description, technology, difficulty, completionStatus;
  final List<dynamic> requirements, exampleInputs, expectedOutputs, hints;
  factory Challenge.fromJson(Map<String, dynamic> j) => Challenge(
    id: j['id']?.toString() ?? '',
    learningPathId: j['learningPathId']?.toString() ?? '',
    title: j['title']?.toString() ?? 'Challenge',
    description: j['description']?.toString() ?? '',
    technology: j['technology']?.toString() ?? '',
    difficulty: j['difficulty']?.toString() ?? '',
    requirements: (j['requirements'] as List?) ?? const [],
    exampleInputs: (j['exampleInputs'] as List?) ?? const [],
    expectedOutputs: (j['expectedOutputs'] as List?) ?? const [],
    hints: (j['hints'] as List?) ?? const [],
    completionStatus: j['completionStatus']?.toString() ?? 'needs_improvement',
  );
}

class DiagnosticResult {
  const DiagnosticResult({required this.status, required this.explanation, required this.limitation, this.suggestedFix = '', this.correctiveExample, this.errorCategory = 'unknown', this.severity = 'info'});
  final String status, explanation, limitation, suggestedFix, errorCategory, severity;
  final String? correctiveExample;
  factory DiagnosticResult.fromJson(Map<String, dynamic> j) => DiagnosticResult(
    status: j['diagnosticStatus']?.toString() ?? j['diagnostic_status']?.toString() ?? 'analysis_failed',
    explanation: j['explanation']?.toString() ?? 'No explanation was returned.',
    limitation: j['diagnosticLimitation']?.toString() ?? 'This analysis checks known patterns and cannot prove code is correct, secure, or complete.',
    suggestedFix: j['suggestedFix']?.toString() ?? '',
    correctiveExample: j['correctiveExample']?.toString(),
    errorCategory: j['errorCategory']?.toString() ?? 'unknown',
    severity: j['severity']?.toString() ?? 'info',
  );
}

class Submission {
  const Submission({required this.id, required this.challengeId, required this.diagnosticStatus, required this.challengeStatus, required this.diagnostic});
  final String id, challengeId, diagnosticStatus, challengeStatus;
  final DiagnosticResult diagnostic;
  factory Submission.fromJson(Map<String, dynamic> j) => Submission(
    id: j['id']?.toString() ?? '',
    challengeId: j['challengeId']?.toString() ?? '',
    diagnosticStatus: j['diagnosticStatus']?.toString() ?? 'analysis_failed',
    challengeStatus: j['challengeStatus']?.toString() ?? 'needs_improvement',
    diagnostic: DiagnosticResult.fromJson(Map<String, dynamic>.from(j['diagnostic'] as Map? ?? const {})),
  );
}

class AnalyticsOverview {
  const AnalyticsOverview({this.completed = 0, this.submissions = 0, this.streak = 0, this.skillProgress = const [], this.topErrorCategories = const [], this.recommendation = ''});
  final int completed, submissions, streak;
  final List<Map<String, dynamic>> skillProgress, topErrorCategories;
  final String recommendation;
  factory AnalyticsOverview.fromJson(Map<String, dynamic> j) => AnalyticsOverview(
    completed: (j['totalCompletedChallenges'] as num?)?.toInt() ?? 0,
    submissions: (j['totalSubmissions'] as num?)?.toInt() ?? 0,
    streak: (j['streak'] as num?)?.toInt() ?? 0,
    skillProgress: (j['skillProgress'] as List? ?? const []).map((e) => Map<String, dynamic>.from(e as Map)).toList(),
    topErrorCategories: (j['topErrorCategories'] as List? ?? const []).map((e) => Map<String, dynamic>.from(e as Map)).toList(),
    recommendation: j['recommendation']?.toString() ?? '',
  );
}
