import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../domain/entities/quiz_result.dart';
import 'correction_screen.dart';

/// États du chargement du résultat (ST-12).
enum ResultLoadStatus { loading, ready, empty, error }

/// ST-12 — « Résultats du devoir » : note délibérée, détail des questions,
/// accès à la correction et dépôt d'une réclamation.
///
/// Le contrat `GET /attempts/:id/result` n'existe pas encore. Le constructeur
/// accepte donc soit des données injectées ([result]), soit un [loader] pour
/// simuler chargement / erreur / absence de résultat. Sans rien, des données
/// de démonstration conformes à la frame ST-12 sont affichées.
class ResultScreen extends StatefulWidget {
  const ResultScreen({
    super.key,
    required this.attemptId,
    this.result,
    this.loader,
    this.onBack,
    this.onBackToCourse,
    this.onOpenCorrection,
    this.onAppeal,
  });

  /// Identifiant de la tentative concernée (transmis à la réclamation).
  final String attemptId;

  /// Données déjà disponibles (court-circuite [loader] si fourni).
  final QuizResult? result;

  /// Chargement asynchrone ; retourner `null` déclenche l'état « vide ».
  final Future<QuizResult?> Function()? loader;

  final VoidCallback? onBack;
  final VoidCallback? onBackToCourse;

  /// Ouverture de la correction ; reçoit l'index dans [QuizResult.questions].
  final ValueChanged<int>? onOpenCorrection;
  final VoidCallback? onAppeal;

  @override
  State<ResultScreen> createState() => _ResultScreenState();
}

class _ResultScreenState extends State<ResultScreen> {
  ResultLoadStatus _status = ResultLoadStatus.loading;
  QuizResult? _data;
  bool _onlyIncorrect = false;

  @override
  void initState() {
    super.initState();
    if (widget.loader != null) {
      _load();
    } else {
      _data = widget.result ?? QuizResult.demo(attemptId: widget.attemptId);
      _status = ResultLoadStatus.ready;
    }
  }

  Future<void> _load() async {
    setState(() => _status = ResultLoadStatus.loading);
    try {
      final data = await widget.loader!();
      if (!mounted) return;
      setState(() {
        _data = data;
        _status =
            data == null ? ResultLoadStatus.empty : ResultLoadStatus.ready;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _status = ResultLoadStatus.error);
    }
  }

  void _back() {
    if (widget.onBack != null) {
      widget.onBack!();
      return;
    }
    context.go('/courses');
  }

  void _backToCourse() {
    if (widget.onBackToCourse != null) {
      widget.onBackToCourse!();
      return;
    }
    context.go('/courses');
  }

  void _appeal() {
    if (widget.onAppeal != null) {
      widget.onAppeal!();
      return;
    }
    context.push('/appeals/new?attemptId=${widget.attemptId}');
  }

  void _openCorrection(int index) {
    final handler = widget.onOpenCorrection;
    if (handler != null) {
      handler(index);
      return;
    }
    final data = _data!;
    Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => CorrectionScreen(
          attemptId: widget.attemptId,
          questions: data.questions,
          initialIndex: index,
          totalQuestions: data.questions.length,
          quizTitle: data.quizTitle,
          onBack: () => Navigator.of(context).pop(),
        ),
      ),
    );
  }

  void _showFilters() {
    final scheme = Theme.of(context).colorScheme;
    showModalBottomSheet<String>(
      context: context,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.all(20),
              child: Text(
                'Filtrer les questions',
                style: AppTheme.titleStyle.copyWith(
                  fontSize: 18,
                  color: scheme.onSurface,
                ),
              ),
            ),
            ListTile(
              title: const Text('Toutes les questions'),
              trailing: _onlyIncorrect
                  ? null
                  : Icon(Icons.check, color: scheme.primary),
              onTap: () => Navigator.of(sheetContext).pop('all'),
            ),
            ListTile(
              title: const Text('Questions incorrectes'),
              trailing: _onlyIncorrect
                  ? Icon(Icons.check, color: scheme.primary)
                  : null,
              onTap: () => Navigator.of(sheetContext).pop('incorrect'),
            ),
          ],
        ),
      ),
    ).then((value) {
      if (value == null || !mounted) return;
      setState(() => _onlyIncorrect = value == 'incorrect');
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        toolbarHeight: 72,
        title: const BrandLogo(height: 32),
        actions: const [TopBarActions()],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.only(
            top: 20,
            left: 20,
            right: 20,
            bottom: 32,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _buildHeader(theme.colorScheme),
              const SizedBox(height: 24),
              _buildStatusBody(theme.colorScheme),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(ColorScheme scheme) => Row(
        children: [
          _BackButton(onTap: _back),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _data?.quizTitle ?? 'Devoir 1',
                  style: AppTheme.titleStyle.copyWith(
                    fontSize: 20,
                    color: scheme.onSurface,
                  ),
                ),
                Text(
                  '${_data?.courseTitle ?? 'Développement mobile'} · Résultats',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          _Pill(
            label: 'CLÔTURÉ',
            dot: true,
            background: scheme.surfaceContainerHighest,
            foreground: scheme.onSurface,
            dotColor: scheme.primary,
          ),
        ],
      );

  Widget _buildStatusBody(ColorScheme scheme) {
    switch (_status) {
      case ResultLoadStatus.loading:
        return const Padding(
          padding: EdgeInsets.symmetric(vertical: 80),
          child: LoadingView(message: 'Chargement du résultat'),
        );
      case ResultLoadStatus.error:
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 48),
          child: ErrorView(
            message: 'Impossible de charger le résultat.',
            onRetry: _load,
          ),
        );
      case ResultLoadStatus.empty:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 32),
                child: EmptyView(
                  icon: Icons.grade_outlined,
                  title: 'Résultat indisponible',
                  subtitle: 'La note de cette tentative nest pas encore '
                      'accessible. Réessayez après la publication.',
                  actionLabel: 'Actualiser',
                  onAction: _load,
                ),
              ),
            ),
            const SizedBox(height: 16),
            OutlinedButton(
                onPressed: _backToCourse, child: const Text('Retour au cours')),
          ],
        );
      case ResultLoadStatus.ready:
        return _buildResult(scheme, _data!);
    }
  }

  Widget _buildResult(ColorScheme scheme, QuizResult data) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _ScoreCard(data: data),
          if (data.appealDeadline != null) ...[
            const SizedBox(height: 16),
            _AppealPeriodCard(
              deadline: data.appealDeadline!,
              onTap: _appeal,
            ),
          ],
          const SizedBox(height: 28),
          _SectionHeader(
            count: data.totalQuestionCount ?? data.questions.length,
            onFiltersTap: _showFilters,
          ),
          const SizedBox(height: 12),
          for (final question in data.questions)
            if (!_onlyIncorrect ||
                question.outcome != QuestionOutcome.correct) ...[
              _QuestionCard(
                question: question,
                onTap: () => _openCorrection(data.questions.indexOf(question)),
              ),
              const SizedBox(height: 12),
            ],
          if (data.unlockedSkill != null) ...[
            const SizedBox(height: 4),
            _SkillCard(skill: data.unlockedSkill!),
            const SizedBox(height: 24),
          ],
          _AppealButton(onTap: _appeal),
          const SizedBox(height: 10),
          const Text(
            'Un dialogue constructif avec votre enseignant sous 48h ouvrées.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: AppTheme.fontFamily,
              fontSize: 12,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 8),
          TextButton.icon(
            onPressed: _backToCourse,
            icon: const Icon(Icons.arrow_back, size: 16),
            label: const Text('Retour au cours'),
          ),
        ],
      );
}

/// Bouton circulaire de retour présent en haut des frames ST-12 à ST-14.
class ScreenBackButton extends StatelessWidget {
  const ScreenBackButton({super.key, this.onTap});

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => _BackButton(onTap: onTap);
}

class _BackButton extends StatelessWidget {
  const _BackButton({this.onTap});

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: CircleAvatar(
          radius: 22,
          backgroundColor: scheme.surface,
          child: Icon(Icons.arrow_back, color: scheme.onSurface, size: 20),
        ),
      ),
    );
  }
}

/// Pastille ronde utilisée pour « CLÔTURÉ » et « En cours de correction ».
class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    required this.background,
    required this.foreground,
    this.dot = false,
    this.dotColor,
  });

  final String label;
  final Color background;
  final Color foreground;
  final bool dot;
  final Color? dotColor;

  @override
  Widget build(BuildContext context) => _Pill(
        label: label,
        background: background,
        foreground: foreground,
        dot: dot,
        dotColor: dotColor,
      );
}

class _Pill extends StatelessWidget {
  const _Pill({
    required this.label,
    required this.background,
    required this.foreground,
    this.dot = false,
    this.dotColor,
  });

  final String label;
  final Color background;
  final Color foreground;
  final bool dot;
  final Color? dotColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (dot) ...[
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: dotColor ?? AppColors.primary,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 7),
          ],
          Text(
            label,
            style: AppTheme.subtitleStyle.copyWith(
              color: foreground,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

/// Carte sombre « Note finale délibérée » du frame ST-12.
class _ScoreCard extends StatelessWidget {
  const _ScoreCard({required this.data});

  final QuizResult data;

  @override
  Widget build(BuildContext context) {
    final progress =
        data.maxScore == 0 ? 0.0 : (data.score / data.maxScore).clamp(0.0, 1.0);
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        gradient: const LinearGradient(
          colors: <Color>[
            AppColors.onPrimaryContainer,
            AppColors.darkSurface,
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: AppColors.darkOnSurface.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.verified,
                      size: 15,
                      color: AppColors.primary,
                    ),
                    SizedBox(width: 6),
                    Text(
                      'Note finale délibérée',
                      style: TextStyle(
                        fontFamily: AppTheme.fontFamily,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppColors.darkOnSurface,
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              Text(
                'Coeff. ${formatPoints(data.coefficient)}',
                style: AppTheme.subtitleStyle.copyWith(
                  color: AppColors.darkOnSurfaceVariant,
                  fontSize: 13,
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Text.rich(
                TextSpan(
                  style: const TextStyle(
                    fontFamily: AppTheme.fontFamily,
                    fontSize: 40,
                    fontWeight: FontWeight.w700,
                    color: AppColors.darkOnSurface,
                  ),
                  children: [
                    TextSpan(
                      text: formatPoints(data.score, fractionDigits: 2),
                    ),
                    TextSpan(
                      text: ' / ${formatPoints(data.maxScore)}',
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w400,
                        color: AppColors.darkOnSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              if (data.mention.isNotEmpty)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 18,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.primary,
                    borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                  ),
                  child: Text(
                    data.mention,
                    style: AppTheme.buttonStyle.copyWith(
                      color: AppColors.onPrimary,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 16),
          ClipRRect(
            borderRadius: BorderRadius.circular(AppTheme.radiusButton),
            child: SizedBox(
              height: 10,
              child: ColoredBox(
                color: AppColors.darkSurfaceVariant,
                child: Align(
                  alignment: Alignment.centerLeft,
                  widthFactor: progress,
                  child: Container(color: AppColors.primary),
                ),
              ),
            ),
          ),
          const SizedBox(height: 14),
          Container(
            height: 1,
            color: AppColors.darkOnSurface.withValues(alpha: 0.16),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              const Icon(Icons.bar_chart, size: 18, color: AppColors.primary),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Moyenne de la classe : '
                  '${data.classAverage == null ? '—' : formatPoints(data.classAverage!, fractionDigits: 2)}'
                  ' / ${formatPoints(data.maxScore)}',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: AppColors.darkOnSurfaceVariant,
                    fontSize: 12,
                  ),
                ),
              ),
              if (data.rank != null)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.darkOnSurface.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                  ),
                  child: Text(
                    'Rang ${data.rank}e / ${data.totalStudents ?? '—'}',
                    style: AppTheme.subtitleStyle.copyWith(
                      color: AppColors.darkOnSurface,
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Bandeau vert clair « Période de recours ouverte ».
class _AppealPeriodCard extends StatelessWidget {
  const _AppealPeriodCard({required this.deadline, required this.onTap});

  final String deadline;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: AppColors.primaryContainer,
      borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            children: [
              CircleAvatar(
                backgroundColor: AppColors.surface,
                child: Icon(Icons.calendar_month_outlined,
                    color: scheme.onPrimaryContainer),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Période de recours ouverte',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onPrimaryContainer,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      'Réclamation possible jusqu’au $deadline'
                      '${deadline.endsWith('.') ? '' : '.'}',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onPrimaryContainer,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: scheme.onPrimaryContainer),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.count, required this.onFiltersTap});

  final int count;
  final VoidCallback onFiltersTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Text(
          'Détail des questions',
          style: AppTheme.titleStyle.copyWith(
            fontSize: 18,
            color: scheme.onSurface,
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
          decoration: BoxDecoration(
            color: scheme.surfaceContainerHighest,
            borderRadius: BorderRadius.circular(AppTheme.radiusButton),
          ),
          child: Text(
            '$count questions',
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurfaceVariant,
              fontSize: 11,
            ),
          ),
        ),
        const Spacer(),
        InkWell(
          onTap: onFiltersTap,
          borderRadius: BorderRadius.circular(AppTheme.radiusButton),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
            child: Row(
              children: [
                Text(
                  'Filtres',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.tertiary,
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(width: 4),
                Icon(Icons.tune, size: 16, color: scheme.tertiary),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// Carte d'une question avec état, points et correction repliable.
class _QuestionCard extends StatelessWidget {
  const _QuestionCard({required this.question, required this.onTap});

  final QuestionResult question;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _OutcomeIcon(outcome: question.outcome),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text.rich(
                      TextSpan(
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                          fontSize: 14,
                        ),
                        children: [
                          TextSpan(
                            text: '${question.id} ${question.kind}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          TextSpan(
                            text: '  ·  ${question.kindDetail}',
                            style: TextStyle(color: scheme.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '${formatPoints(question.points)} / '
                        '${formatPoints(question.maxPoints)}',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 6),
                      _OutcomeBadge(outcome: question.outcome),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Padding(
                padding: const EdgeInsets.only(left: 44),
                child: Text(
                  question.statement,
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurface,
                  ),
                ),
              ),
              if (question.expectedAnswer != null) ...[
                const SizedBox(height: 12),
                Theme(
                  data: themeForExpansion(context),
                  child: ExpansionTile(
                    tilePadding: EdgeInsets.zero,
                    childrenPadding: const EdgeInsets.only(
                      left: 8,
                      right: 8,
                      bottom: 12,
                    ),
                    iconColor: scheme.tertiary,
                    collapsedIconColor: scheme.onSurfaceVariant,
                    leading: Icon(Icons.lightbulb_outlined,
                        size: 18, color: scheme.tertiary),
                    title: Text(
                      'Réponse attendue : ${question.expectedAnswer}',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onSurface,
                        fontSize: 13,
                      ),
                    ),
                    children: [
                      Text(
                        question.explanation ??
                            'La correction détaillée est disponible dans la '
                                'vue correction.',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              if (question.comment != null) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(AppTheme.radiusField),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const CircleAvatar(
                        radius: 16,
                        backgroundColor: AppColors.success,
                        child: Icon(Icons.school_outlined,
                            size: 16, color: AppColors.onSuccess),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'COMMENTAIRE DE L’ÉVALUATEUR  '
                                      '${question.evaluator ?? ''}'
                                  .trimRight(),
                              style: AppTheme.fieldLabelStyle.copyWith(
                                color: scheme.onSurface,
                                fontSize: 10,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              question.comment!,
                              style: AppTheme.subtitleStyle.copyWith(
                                color: scheme.onSurfaceVariant,
                                fontStyle: FontStyle.italic,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  /// Neutralise le fond des ExpansionTile pour garder la carte blanche.
  ThemeData themeForExpansion(BuildContext context) {
    final theme = Theme.of(context);
    return theme.copyWith(
      expansionTileTheme: const ExpansionTileThemeData(
        backgroundColor: Colors.transparent,
        collapsedBackgroundColor: Colors.transparent,
        shape: Border(),
        collapsedShape: Border(),
      ),
    );
  }
}

class _OutcomeIcon extends StatelessWidget {
  const _OutcomeIcon({required this.outcome});

  final QuestionOutcome outcome;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    late final Color background;
    late final Color foreground;
    late final IconData icon;
    switch (outcome) {
      case QuestionOutcome.correct:
        background = AppColors.primaryContainer;
        foreground = AppColors.onPrimaryContainer;
        icon = Icons.check;
      case QuestionOutcome.incorrect:
        background = AppColors.errorContainer;
        foreground = AppColors.error;
        icon = Icons.close;
      case QuestionOutcome.partial:
        background = scheme.surfaceContainerHighest;
        foreground = scheme.onSurfaceVariant;
        icon = Icons.edit_note_outlined;
      case QuestionOutcome.pending:
        background = scheme.surfaceContainerHighest;
        foreground = scheme.onSurfaceVariant;
        icon = Icons.schedule;
    }
    return CircleAvatar(
      radius: 18,
      backgroundColor: background,
      child: Icon(icon, size: 18, color: foreground),
    );
  }
}

class _OutcomeBadge extends StatelessWidget {
  const _OutcomeBadge({required this.outcome});

  final QuestionOutcome outcome;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    late final String label;
    late final Color background;
    late final Color foreground;
    switch (outcome) {
      case QuestionOutcome.correct:
        label = 'Correct';
        background = AppColors.primaryContainer;
        foreground = AppColors.onPrimaryContainer;
      case QuestionOutcome.incorrect:
        label = 'Faux';
        background = AppColors.errorContainer;
        foreground = AppColors.error;
      case QuestionOutcome.partial:
        label = 'Partiel';
        background = scheme.surfaceContainerHighest;
        foreground = scheme.onSurfaceVariant;
      case QuestionOutcome.pending:
        label = 'En attente';
        background = scheme.surfaceContainerHighest;
        foreground = scheme.onSurfaceVariant;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
      ),
      child: Text(
        label,
        style: AppTheme.subtitleStyle.copyWith(
          color: foreground,
          fontSize: 11,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

/// Bandeau « Compétence débloquée » en bas de la frame ST-12.
class _SkillCard extends StatelessWidget {
  const _SkillCard({required this.skill});

  final String skill;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Row(
        children: [
          const CircleAvatar(
            backgroundColor: AppColors.primary,
            child:
                Icon(Icons.emoji_events_outlined, color: AppColors.onPrimary),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Compétence débloquée',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurface,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  skill,
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AppealButton extends StatelessWidget {
  const _AppealButton({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return FilledButton.icon(
      onPressed: onTap,
      icon: const Icon(Icons.flag_outlined, color: AppColors.primary),
      label: const Text('Contester une note'),
      style: FilledButton.styleFrom(
        backgroundColor: AppColors.onPrimaryContainer,
        foregroundColor: AppColors.darkOnSurface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTheme.radiusButton),
        ),
        padding: const EdgeInsets.symmetric(vertical: 16),
      ),
    );
  }
}
