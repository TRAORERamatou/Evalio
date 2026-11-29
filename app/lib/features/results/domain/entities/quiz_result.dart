import 'package:equatable/equatable.dart';

/// État pédagogique d'une question corrigée (frame ST-12).
enum QuestionOutcome { correct, incorrect, partial, pending }

/// Formate un nombre de points à la française (virgule décimale).
///
/// [fractionDigits] force un nombre de décimales (ex. 15,50 pour la note
/// finale) ; sinon les décimales inutiles sont retirées (ex. 2 au lieu de
/// 2,0 pour une question).
String formatPoints(double value, {int fractionDigits = 0}) {
  if (fractionDigits > 0) {
    return value.toStringAsFixed(fractionDigits).replaceFirst('.', ',');
  }
  if (value == value.roundToDouble()) return value.toInt().toString();
  return value.toString().replaceFirst('.', ',');
}

/// Une proposition de réponse affichée dans la correction (frame ST-14).
class CorrectionOption extends Equatable {
  const CorrectionOption({
    required this.label,
    required this.selected,
    required this.correct,
    this.note,
  });

  final String label;
  final bool selected;
  final bool correct;

  /// Explication courte sous la proposition (ex. « Vous avez sélectionné… »).
  final String? note;

  @override
  List<Object?> get props => [label, selected, correct, note];
}

/// Résultat d'une question, utilisé par ST-12 et ST-14.
///
/// Les champs de correction sont optionnels : le contrat
/// `GET /attempts/:id/result` n'est pas encore implémenté
/// (voir `docs/16-inventaire-ecarts.md`), ces données sont donc injectables.
class QuestionResult extends Equatable {
  const QuestionResult({
    required this.id,
    required this.kind,
    required this.kindDetail,
    required this.statement,
    required this.points,
    required this.maxPoints,
    required this.outcome,
    this.expectedAnswer,
    this.studentAnswer,
    this.correctAnswer,
    this.comment,
    this.evaluator,
    this.options,
    this.explanation,
    this.resourceLabel,
    this.resourceDetail,
  });

  /// Libellé court de la question (ex. « Q2 »).
  final String id;

  /// Famille de la question (ex. « Choix » / « Rédigée »).
  final String kind;

  /// Précision du type (ex. « Choix unique » / « Réponse libre »).
  final String kindDetail;

  final String statement;
  final double points;
  final double maxPoints;
  final QuestionOutcome outcome;

  /// Réponse attendue affichée sous forme repliable dans ST-12.
  final String? expectedAnswer;

  /// Réponse donnée par l'étudiant (ST-14).
  final String? studentAnswer;

  /// Bonne réponse pour une question rédigée (ST-14).
  final String? correctAnswer;

  /// Commentaire de l'évaluateur (ST-12 / ST-14).
  final String? comment;
  final String? evaluator;

  /// Propositions pour une question à choix unique (ST-14).
  final List<CorrectionOption>? options;

  /// Explication pédagogique (ST-14).
  final String? explanation;
  final String? resourceLabel;
  final String? resourceDetail;

  /// Jeu de démonstration exact de la frame ST-14 (correction Q2).
  static QuestionResult correctionDemo() => const QuestionResult(
        id: 'Q2',
        kind: 'Choix',
        kindDetail: 'Choix unique',
        statement: 'Quel paquet contient les DTO ?',
        points: 0,
        maxPoints: 2,
        outcome: QuestionOutcome.incorrect,
        options: <CorrectionOption>[
          CorrectionOption(
            label: 'data',
            selected: true,
            correct: false,
            note: 'Vous avez sélectionné ce paquet lors de votre soumission.',
          ),
          CorrectionOption(
            label: 'domain',
            selected: false,
            correct: true,
            note:
                'Ce choix structurel garantit l’indépendance du modèle métier.',
          ),
          CorrectionOption(
            label: 'presentation',
            selected: false,
            correct: false,
          ),
        ],
        explanation:
            'Les Data Transfer Objects (DTO) appartiennent à la couche domaine '
            'ou à la passerelle de mapping de données selon l’architecture en '
            'couches étudiée. La couche data ne stocke que les entités brutes '
            'et DAO.',
        resourceLabel: 'Consulter la leçon 4 (PDF)',
        resourceDetail: 'Diapo 12 · Architecture Applicative',
      );

  @override
  List<Object?> get props => [
        id,
        kind,
        kindDetail,
        statement,
        points,
        maxPoints,
        outcome,
        expectedAnswer,
        studentAnswer,
        correctAnswer,
        comment,
        evaluator,
        options,
        explanation,
        resourceLabel,
        resourceDetail,
      ];
}

/// Résultat complet d'une tentative corrigée (frame ST-12).
class QuizResult extends Equatable {
  const QuizResult({
    required this.attemptId,
    required this.quizTitle,
    required this.courseTitle,
    required this.score,
    required this.maxScore,
    required this.questions,
    this.coefficient = 1,
    this.mention = '',
    this.classAverage,
    this.rank,
    this.totalStudents,
    this.appealDeadline,
    this.unlockedSkill,
    this.totalQuestionCount,
  });

  final String attemptId;
  final String quizTitle;
  final String courseTitle;
  final double score;
  final double maxScore;
  final double coefficient;
  final String mention;
  final double? classAverage;
  final int? rank;
  final int? totalStudents;

  /// Libellé de la date limite de réclamation (ex. « 18 déc. »).
  final String? appealDeadline;

  final String? unlockedSkill;
  final List<QuestionResult> questions;

  /// Nombre total de questions du devoir, quand la démo n'en affiche qu'une
  /// partie (frame ST-12 : « 9 questions » pour 3 cartes visibles).
  final int? totalQuestionCount;

  /// Données de démonstration fidèles à la frame ST-12.
  ///
  /// Tant que `GET /attempts/:id/result` n'existe pas, elles rendent l'écran
  /// lisible sans inventer d'appel réseau.
  static QuizResult demo({required String attemptId}) => QuizResult(
        attemptId: attemptId,
        quizTitle: 'Devoir 1',
        courseTitle: 'Développement mobile',
        score: 15.5,
        maxScore: 20,
        coefficient: 3,
        mention: 'B+',
        classAverage: 13.4,
        rank: 3,
        totalStudents: 42,
        appealDeadline: '18 déc.',
        unlockedSkill: 'Architecture Compose & Flux réactifs validés à 8',
        totalQuestionCount: 9,
        questions: const <QuestionResult>[
          QuestionResult(
            id: 'Q1',
            kind: 'Choix',
            kindDetail: 'Choix unique',
            statement: 'Cycle de vie de l’Activity et persistance d’état.',
            points: 2,
            maxPoints: 2,
            outcome: QuestionOutcome.correct,
          ),
          QuestionResult(
            id: 'Q2',
            kind: 'Choix',
            kindDetail: 'Choix unique',
            statement: 'Gestion des threads asynchrones via Coroutines.',
            points: 0,
            maxPoints: 2,
            outcome: QuestionOutcome.incorrect,
            expectedAnswer: 'Dispatchers.IO',
            explanation:
                'Les coroutines s’exécutent sur Dispatchers.IO pour les '
                'opérations d’entrées/sorties.',
          ),
          QuestionResult(
            id: 'Q9',
            kind: 'Rédigée',
            kindDetail: 'Réponse libre',
            statement: 'Architecture MVVM et injection de dépendances.',
            points: 3.5,
            maxPoints: 5,
            outcome: QuestionOutcome.partial,
            comment: '« Bien, il manque les tests. »',
            evaluator: 'M. Laurent',
          ),
        ],
      );

  /// Données de démonstration fidèles à la frame ST-14.
  static QuizResult correctionDemo({required String attemptId}) => QuizResult(
        attemptId: attemptId,
        quizTitle: 'Devoir 1',
        courseTitle: 'Développement mobile',
        score: 0,
        maxScore: 20,
        questions: <QuestionResult>[QuestionResult.correctionDemo()],
      );

  @override
  List<Object?> get props => [
        attemptId,
        quizTitle,
        courseTitle,
        score,
        maxScore,
        coefficient,
        mention,
        classAverage,
        rank,
        totalStudents,
        appealDeadline,
        unlockedSkill,
        questions,
        totalQuestionCount,
      ];
}
