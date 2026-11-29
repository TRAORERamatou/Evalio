import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../quizzes/domain/entities/quiz.dart';
import '../../../quizzes/domain/repositories/quiz_repository.dart';
import '../../domain/entities/course.dart';
import '../../domain/repositories/course_repository.dart';

/// Écrans ST-03 / ST-04 : détail d'un cours (évaluations et relevé de notes).
///
/// Le cours est fourni directement ([course]) ou chargé via
/// [CourseRepository.getCourse]. Les quizzes sont chargés via le
/// [QuizRepository] global (ou injecté dans les tests).
class CourseDetailScreen extends StatefulWidget {
  const CourseDetailScreen({
    super.key,
    required this.courseId,
    this.course,
    this.repository,
    this.quizRepository,
  });

  final String courseId;
  final Course? course;
  final CourseRepository? repository;
  final QuizRepository? quizRepository;

  @override
  State<CourseDetailScreen> createState() => _CourseDetailScreenState();
}

class _CourseDetailScreenState extends State<CourseDetailScreen> {
  CourseRepository? _injectedRepository;
  QuizRepository? _injectedQuizRepository;

  Course? _course;
  List<Quiz> _quizzes = <Quiz>[];
  bool _loading = true;
  String? _error;
  int _tab = 0;

  CourseRepository get _repository =>
      _injectedRepository ?? getIt<CourseRepository>();

  QuizRepository? get _quizRepository =>
      _injectedQuizRepository ??
      (getIt.isRegistered<QuizRepository>() ? getIt<QuizRepository>() : null);

  @override
  void initState() {
    super.initState();
    _injectedRepository = widget.repository;
    _injectedQuizRepository = widget.quizRepository;
    _course = widget.course;
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    var course = _course;
    if (course == null) {
      final result = await _repository.getCourse(widget.courseId);
      if (result is Success<Course>) {
        course = result.value;
      } else {
        _error = _failureMessage(
          (result as FailureResult<Course>).failure,
        );
      }
    }

    // Les quizzes sont facultatifs : l'écran reste utilisable si le dépôt
    // n'est pas enregistré (tests isolés, API momentanément indisponible).
    var quizzes = <Quiz>[];
    final quizRepository = _quizRepository;
    if (quizRepository != null) {
      try {
        quizzes = await quizRepository.getQuizzesByCourse(widget.courseId);
      } catch (_) {
        quizzes = <Quiz>[];
      }
    }

    if (!mounted) return;
    setState(() {
      _course = course;
      _quizzes = quizzes;
      _loading = false;
    });
  }

  String _failureMessage(Object? failure) {
    if (failure is Failure) return failure.message;
    return failure?.toString() ?? 'Impossible de charger ce cours.';
  }

  void _showComingSoon(String message) {
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Fonctionnalité à venir'),
        content: Text(message),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Compris'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    if (_loading) {
      return Scaffold(
        backgroundColor: theme.scaffoldBackgroundColor,
        body: const SafeArea(
          child: LoadingView(message: 'Chargement du cours'),
        ),
      );
    }
    if (_error != null || _course == null) {
      return Scaffold(
        backgroundColor: theme.scaffoldBackgroundColor,
        body: SafeArea(
          child: ErrorView(
            message: _error ?? 'Ce cours est introuvable.',
            onRetry: _load,
          ),
        ),
      );
    }

    final course = _course!;
    final scheme = theme.colorScheme;
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
              child: Image.asset(
                'assets/images/evalio-logo.png',
                height: 32,
                alignment: Alignment.centerLeft,
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.arrow_back),
                    tooltip: 'Retour',
                    onPressed: () => Navigator.of(context).maybePop(),
                  ),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          course.title,
                          style: AppTheme.titleStyle.copyWith(
                            color: scheme.onSurface,
                            fontSize: 20,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          [
                            if (course.code != null && course.code!.isNotEmpty)
                              'Code ${course.code}',
                            'Enseignant : ${course.teacherId}',
                          ].join(' · '),
                          style: AppTheme.subtitleStyle.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            _SegmentedTabs(
              selected: _tab,
              onChanged: (index) => setState(() => _tab = index),
            ),
            Expanded(
              child: _tab == 0
                  ? ListView(
                      padding: const EdgeInsets.only(
                        top: 20,
                        left: 20,
                        right: 20,
                        bottom: 32,
                      ),
                      children: [
                        _LiveCard(
                          onJoin: () => _showComingSoon(
                            'La session en direct sera disponible prochainement.',
                          ),
                        ),
                        const SizedBox(height: 28),
                        Text(
                          'Évaluations',
                          style: AppTheme.titleStyle.copyWith(
                            color: scheme.onSurface,
                            fontSize: 20,
                          ),
                        ),
                        const SizedBox(height: 12),
                        if (_quizzes.isEmpty)
                          const Card(
                            child: Padding(
                              padding: EdgeInsets.symmetric(vertical: 24),
                              child: EmptyView(
                                icon: Icons.quiz_outlined,
                                title: 'Aucune évaluation',
                                subtitle:
                                    'Ce cours n\'a pas encore de quiz publié.',
                              ),
                            ),
                          )
                        else
                          for (final quiz in _quizzes)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: _QuizCard(
                                quiz: quiz,
                                onTap: () => context.push(
                                  '/courses/${widget.courseId}/quizzes/${quiz.id}/rules',
                                ),
                              ),
                            ),
                      ],
                    )
                  : _gradesView(theme),
            ),
          ],
        ),
      ),
    );
  }

  /// Onglet « Relevé de notes » : l'API des résultats n'existe pas encore.
  Widget _gradesView(ThemeData theme) {
    final scheme = theme.colorScheme;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: scheme.primaryContainer,
                  child: Icon(
                    Icons.leaderboard_outlined,
                    color: scheme.onPrimaryContainer,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'Relevé de notes',
                  style: AppTheme.titleStyle.copyWith(
                    color: scheme.onSurface,
                    fontSize: 18,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Text(
                  'Les notes seront publiées après la délibération du jury.',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// Segmented control « Évaluations / Relevé de notes » du frame ST-03.
class _SegmentedTabs extends StatelessWidget {
  const _SegmentedTabs({required this.selected, required this.onChanged});

  final int selected;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 20),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
      ),
      child: Row(
        children: [
          Expanded(
            child: _tab(context, 'Évaluations', 0),
          ),
          Expanded(
            child: _tab(context, 'Relevé de notes', 1),
          ),
        ],
      ),
    );
  }

  Widget _tab(BuildContext context, String label, int index) {
    final active = selected == index;
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      selected: active,
      button: true,
      child: GestureDetector(
        onTap: () => onChanged(index),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: active ? AppColors.text : Colors.transparent,
            borderRadius: BorderRadius.circular(AppTheme.radiusButton),
          ),
          child: Text(
            label,
            style: AppTheme.subtitleStyle.copyWith(
              color: active ? scheme.surface : scheme.onSurfaceVariant,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
            textAlign: TextAlign.center,
          ),
        ),
      ),
    );
  }
}

/// Bannière sombre « Quiz en direct » du frame ST-03.
class _LiveCard extends StatelessWidget {
  const _LiveCard({required this.onJoin});

  final VoidCallback onJoin;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.onPrimaryContainer,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -50,
            top: -60,
            child: Container(
              width: 200,
              height: 200,
              decoration: BoxDecoration(
                color: AppColors.success.withValues(alpha: 0.28),
                shape: BoxShape.circle,
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: AppColors.primary,
                  borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: const BoxDecoration(
                        color: AppColors.onPrimary,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    const Text(
                      'En direct',
                      style: TextStyle(
                        fontFamily: AppTheme.fontFamily,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: AppColors.onPrimary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              const Text(
                'Quiz en direct',
                style: TextStyle(
                  fontFamily: AppTheme.fontFamily,
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  color: AppColors.darkOnSurface,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Répondez avec votre classe, en temps réel.',
                style: TextStyle(
                  fontFamily: AppTheme.fontFamily,
                  fontSize: 13,
                  color: AppColors.darkOnSurfaceVariant,
                ),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: onJoin,
                  icon: const Icon(Icons.arrow_forward),
                  label: const Text('Rejoindre avec un PIN'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Carte d'une évaluation dans le détail du cours (frame ST-03).
class _QuizCard extends StatelessWidget {
  const _QuizCard({required this.quiz, required this.onTap});

  final Quiz quiz;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final status = quiz.status.toLowerCase();
    final open = status == 'open' || status == 'ouvert';
    final badgeColor =
        open ? scheme.primaryContainer : scheme.surfaceContainerHighest;
    final badgeText = open ? 'Ouvert' : 'Résultat';
    final duration =
        quiz.durationSec == null ? '' : '${quiz.durationSec! ~/ 60} min · ';

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: badgeColor,
                        borderRadius:
                            BorderRadius.circular(AppTheme.radiusButton),
                      ),
                      child: Text(
                        badgeText,
                        style: AppTheme.subtitleStyle.copyWith(
                          color: open
                              ? scheme.onPrimaryContainer
                              : scheme.onSurfaceVariant,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      quiz.title,
                      style: AppTheme.titleStyle.copyWith(
                        color: scheme.onSurface,
                        fontSize: 16,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      open
                          ? '${duration}Fenêtre d\'ouverture active'
                          : 'Votre résultat est disponible',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              CircleAvatar(
                backgroundColor:
                    open ? scheme.primary : scheme.surfaceContainerHighest,
                child: Icon(
                  Icons.arrow_forward,
                  color: open ? scheme.onPrimary : scheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
