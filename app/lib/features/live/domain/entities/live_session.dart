import 'package:equatable/equatable.dart';

/// Métadonnées d'une session live rejointe via REST (`POST /live-sessions/join`).
class LiveSessionInfo extends Equatable {
  const LiveSessionInfo({
    required this.id,
    required this.quizId,
    required this.status,
    this.pin = '',
    this.participantCount = 0,
  });

  final String id;
  final String quizId;

  /// Statut serveur : `waiting`, `running` ou `ended`.
  final String status;
  final String pin;
  final int participantCount;

  @override
  List<Object?> get props => [id, quizId, status, pin, participantCount];
}

/// Données des écrans live (ST-17 à ST-20).
///
/// Injectables dans les écrans en mode démo ou alimentées par [LiveBloc].

/// Une question en direct, avec ses quatre propositions (ST-18).
class LiveQuestion extends Equatable {
  const LiveQuestion({
    required this.id,
    required this.statement,
    required this.options,
    this.optionIds = const <String>[],
    this.secondsRemaining = 12,
    this.answeredCount = 31,
    this.totalPlayers = 42,
  });

  /// Libellé court ou identifiant de la question (ex. « Q3 »).
  final String id;
  final String statement;

  /// Quatre propositions dans l'ordre A, B, C, D.
  final List<String> options;

  /// Identifiants serveur des propositions (même ordre que [options]).
  final List<String> optionIds;

  /// Temps restant affiché par le minuteur (en secondes).
  final int secondsRemaining;
  final int answeredCount;
  final int totalPlayers;

  /// Retourne l'identifiant serveur de la proposition à [index], ou l'index en texte.
  String optionIdAt(int index) =>
      index >= 0 && index < optionIds.length ? optionIds[index] : '$index';

  /// Lettre associée à une proposition (0 → A, 1 → B, …).
  String letterAt(int index) => String.fromCharCode(65 + index);

  /// Jeu de démonstration fidèle au wireframe ST-18.
  static LiveQuestion demo() => const LiveQuestion(
        id: 'Q3',
        statement: 'Que signifie DI ?',
        options: <String>[
          'Injection de dépendances',
          'Interface de données',
          'Entrée directe',
          'Index de domaine',
        ],
        secondsRemaining: 12,
        answeredCount: 31,
        totalPlayers: 42,
      );

  @override
  List<Object?> get props => [
        id,
        statement,
        options,
        optionIds,
        secondsRemaining,
        answeredCount,
        totalPlayers,
      ];
}

/// Correction d'une question en direct (ST-19).
class LiveReviewData extends Equatable {
  const LiveReviewData({
    required this.question,
    required this.correctIndex,
    required this.distribution,
    required this.pointsEarned,
    required this.rank,
    required this.totalPlayers,
    required this.totalScore,
    this.selectedIndex,
  });

  final LiveQuestion question;

  /// Index de la bonne réponse dans [question.options].
  final int correctIndex;

  /// Répartition des réponses en pourcentages, dans l'ordre A/B/C/D.
  final List<double> distribution;

  final int pointsEarned;
  final int rank;
  final int totalPlayers;
  final int totalScore;

  /// Proposition choisie par l'étudiant ; `null` si aucune réponse envoyée.
  final int? selectedIndex;

  bool get isCorrect => selectedIndex == correctIndex;

  /// Jeu de démonstration fidèle au wireframe ST-19.
  static LiveReviewData demo() => LiveReviewData(
        question: LiveQuestion.demo(),
        correctIndex: 0,
        distribution: const <double>[78, 12, 6, 4],
        pointsEarned: 820,
        selectedIndex: 0,
        rank: 5,
        totalPlayers: 42,
        totalScore: 2340,
      );

  @override
  List<Object?> get props => [
        question,
        correctIndex,
        distribution,
        pointsEarned,
        rank,
        totalPlayers,
        totalScore,
        selectedIndex,
      ];
}

/// Une ligne du classement (ST-20).
class LiveLeaderboardEntry extends Equatable {
  const LiveLeaderboardEntry({
    required this.rank,
    required this.name,
    required this.score,
    this.isYou = false,
  });

  final int rank;
  final String name;
  final int score;
  final bool isYou;

  @override
  List<Object?> get props => [rank, name, score, isYou];
}

/// Classement final d'une session (ST-20).
class LiveLeaderboardData extends Equatable {
  const LiveLeaderboardData({
    required this.entries,
    required this.yourRank,
    required this.yourScore,
  });

  final List<LiveLeaderboardEntry> entries;
  final int yourRank;
  final int yourScore;

  /// Jeu de démonstration fidèle au wireframe ST-20.
  ///
  /// La quatrième place est ajoutée pour que le rang 5 de l'étudiant reste
  /// cohérent ; le wireframe l'élidait par manque de place.
  static LiveLeaderboardData demo() => const LiveLeaderboardData(
        yourRank: 5,
        yourScore: 2340,
        entries: <LiveLeaderboardEntry>[
          LiveLeaderboardEntry(rank: 1, name: 'Fatoumata B.', score: 3180),
          LiveLeaderboardEntry(rank: 2, name: 'Ibrahim K.', score: 3060),
          LiveLeaderboardEntry(rank: 3, name: 'Esther O.', score: 2990),
          LiveLeaderboardEntry(rank: 4, name: 'Kader S.', score: 2710),
          LiveLeaderboardEntry(
            rank: 5,
            name: 'Vous',
            score: 2340,
            isYou: true,
          ),
        ],
      );

  @override
  List<Object?> get props => [entries, yourRank, yourScore];
}

/// Scores affichés avec un espace de milliers français (ex. « 3 180 »).
String formatLiveScore(int value) {
  final digits = value.toString();
  final buffer = StringBuffer();
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) buffer.write(' ');
    buffer.write(digits[i]);
  }
  return buffer.toString();
}
