import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../domain/entities/quiz_result.dart';
import 'result_screen.dart';

/// ST-14 — « Correction Q2 » : énoncé, réponse de l'étudiant, réponse
/// attendue, barème, explication pédagogique et navigation entre questions.
///
/// Les données sont injectables car l'endpoint de correction n'existe pas
/// encore (`docs/16-inventaire-ecarts.md`). Sans données fournies, la frame
/// ST-14 est reproduite avec la question DTO de démonstration.
class CorrectionScreen extends StatefulWidget {
  const CorrectionScreen({
    super.key,
    required this.attemptId,
    this.questions = const <QuestionResult>[],
    this.initialIndex = 0,
    this.totalQuestions = 20,
    this.quizTitle = 'Devoir 1',
    this.onBack,
    this.onQuestionChanged,
    this.onOpenResource,
  });

  final String attemptId;
  final List<QuestionResult> questions;
  final int initialIndex;

  /// Nombre total de questions du devoir (affiché dans le sous-titre).
  final int totalQuestions;
  final String quizTitle;
  final VoidCallback? onBack;
  final ValueChanged<int>? onQuestionChanged;
  final VoidCallback? onOpenResource;

  @override
  State<CorrectionScreen> createState() => _CorrectionScreenState();
}

class _CorrectionScreenState extends State<CorrectionScreen> {
  late final List<QuestionResult> _questions;
  late int _index;

  @override
  void initState() {
    super.initState();
    _questions = widget.questions.isEmpty
        ? <QuestionResult>[QuestionResult.correctionDemo()]
        : widget.questions;
    _index = widget.initialIndex < 0
        ? 0
        : widget.initialIndex.clamp(0, _questions.length - 1);
  }

  QuestionResult get _question => _questions[_index];

  void _back() {
    final handler = widget.onBack;
    if (handler != null) {
      handler();
      return;
    }
    final navigator = Navigator.of(context);
    if (navigator.canPop()) {
      navigator.pop();
      return;
    }
    context.go('/courses');
  }

  void _goTo(int index) {
    if (index < 0 || index >= _questions.length) return;
    setState(() => _index = index);
    widget.onQuestionChanged?.call(index);
  }

  void _openResource() {
    final handler = widget.onOpenResource;
    if (handler != null) {
      handler();
      return;
    }
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Ressource bientôt disponible'),
        content: const Text(
          'Le support PDF de la leçon sera ajouté prochainement.',
        ),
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
    final scheme = theme.colorScheme;
    final question = _question;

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
              Row(
                children: [
                  ScreenBackButton(onTap: _back),
                  const Spacer(),
                  StatusPill(
                    label: 'En cours de correction',
                    background: scheme.primaryContainer,
                    foreground: scheme.onPrimaryContainer,
                    dot: true,
                    dotColor: scheme.primary,
                  ),
                ],
              ),
              const SizedBox(height: 24),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Correction du devoir',
                          style: AppTheme.titleStyle.copyWith(
                            fontSize: 18,
                            color: scheme.onSurface,
                          ),
                        ),
                        Text(
                          '${widget.quizTitle} · ${question.id} sur '
                          '${widget.totalQuestions}',
                          style: AppTheme.subtitleStyle.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Row(
                    children: [
                      Icon(Icons.close, size: 16, color: scheme.onSurface),
                      const SizedBox(width: 4),
                      Text(
                        '${formatPoints(question.points)} / '
                        '${formatPoints(question.maxPoints)} pt',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 20),
              _QuestionStatement(question: question),
              const SizedBox(height: 12),
              if (question.options != null)
                for (final option in question.options!) ...[
                  _OptionCard(option: option),
                  const SizedBox(height: 12),
                ]
              else ...[
                if (question.studentAnswer != null)
                  _AnswerCard(
                    icon: Icons.close,
                    label: 'Votre réponse',
                    value: question.studentAnswer!,
                    color: scheme.error,
                  ),
                if (question.correctAnswer != null)
                  _AnswerCard(
                    icon: Icons.check,
                    label: 'Réponse attendue',
                    value: question.correctAnswer!,
                    color: AppColors.success,
                  ),
                if (question.comment != null)
                  _AnswerCard(
                    icon: Icons.school_outlined,
                    label: 'Commentaire de l’évaluateur '
                            '${question.evaluator ?? ''}'
                        .trimRight(),
                    value: question.comment!,
                    color: scheme.onSurfaceVariant,
                  ),
              ],
              if (question.explanation != null) ...[
                const SizedBox(height: 8),
                _ExplanationCard(
                  explanation: question.explanation!,
                  resourceLabel: question.resourceLabel,
                  resourceDetail: question.resourceDetail,
                  onResourceTap: _openResource,
                ),
              ],
              const SizedBox(height: 24),
              _NavigationRow(
                index: _index,
                length: _questions.length,
                onPrevious: () => _goTo(_index - 1),
                onNext: () => _goTo(_index + 1),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Bloc « CHOIX UNIQUE / Barème » avec l'énoncé (frame ST-14).
class _QuestionStatement extends StatelessWidget {
  const _QuestionStatement({required this.question});

  final QuestionResult question;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.radio_button_checked,
                    size: 18, color: scheme.onSurface),
                const SizedBox(width: 8),
                Text(
                  question.kindDetail.toUpperCase(),
                  style: AppTheme.fieldLabelStyle.copyWith(
                    color: scheme.onSurface,
                  ),
                ),
                const Spacer(),
                Text(
                  'Barème : ${formatPoints(question.maxPoints)} pts',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),
            Text(
              question.statement,
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurface,
                fontSize: 15,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Une proposition de QCM avec son badge (« Votre réponse », etc.).
class _OptionCard extends StatelessWidget {
  const _OptionCard({required this.option});

  final CorrectionOption option;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    late final IconData icon;
    late final Color iconColor;
    late final String badgeLabel;
    late final Color badgeBackground;
    late final Color badgeForeground;
    if (option.selected) {
      icon = Icons.close;
      iconColor = scheme.error;
      badgeLabel = option.correct
          ? 'Votre réponse (Correcte)'
          : 'Votre réponse (Incorrecte)';
      badgeBackground = AppColors.errorContainer;
      badgeForeground = scheme.error;
    } else if (option.correct) {
      icon = Icons.check;
      iconColor = AppColors.success;
      badgeLabel = 'Réponse attendue';
      badgeBackground = AppColors.primaryContainer;
      badgeForeground = AppColors.onPrimaryContainer;
    } else {
      icon = Icons.circle_outlined;
      iconColor = scheme.onSurfaceVariant;
      badgeLabel = 'Non retenu';
      badgeBackground = scheme.surfaceContainerHighest;
      badgeForeground = scheme.onSurfaceVariant;
    }

    return Card(
      color: option.selected || option.correct
          ? scheme.surface
          : scheme.surfaceContainerHighest,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: iconColor, size: 20),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          option.label,
                          style: AppTheme.subtitleStyle.copyWith(
                            color: option.selected || option.correct
                                ? scheme.onSurface
                                : scheme.onSurfaceVariant,
                            fontSize: 15,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: badgeBackground,
                          borderRadius:
                              BorderRadius.circular(AppTheme.radiusButton),
                        ),
                        child: Text(
                          badgeLabel,
                          style: AppTheme.subtitleStyle.copyWith(
                            color: badgeForeground,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (option.note != null) ...[
                    const SizedBox(height: 10),
                    Text(
                      option.note!,
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Réponse de l'étudiant / réponse attendue pour une question rédigée.
class _AnswerCard extends StatelessWidget {
  const _AnswerCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.color,
  });

  final IconData icon;
  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    value,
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
    );
  }
}

/// Encadré « Explication pédagogique » avec accès à la ressource.
class _ExplanationCard extends StatelessWidget {
  const _ExplanationCard({
    required this.explanation,
    required this.onResourceTap,
    this.resourceLabel,
    this.resourceDetail,
  });

  final String explanation;
  final String? resourceLabel;
  final String? resourceDetail;
  final VoidCallback onResourceTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.lightbulb_outlined,
                  size: 18, color: scheme.onSurfaceVariant),
              const SizedBox(width: 10),
              Text(
                'Explication pédagogique',
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurface,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            explanation,
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurface,
              fontSize: 14,
            ),
          ),
          if (resourceLabel != null) ...[
            const SizedBox(height: 18),
            InkWell(
              onTap: onResourceTap,
              borderRadius: BorderRadius.circular(AppTheme.radiusField),
              child: Row(
                children: [
                  CircleAvatar(
                    backgroundColor: scheme.surface,
                    child: Icon(Icons.menu_book_outlined,
                        color: scheme.onSurfaceVariant),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          resourceLabel!,
                          style: AppTheme.subtitleStyle.copyWith(
                            color: scheme.onSurface,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (resourceDetail != null)
                          Text(
                            resourceDetail!,
                            style: AppTheme.subtitleStyle.copyWith(
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                      ],
                    ),
                  ),
                  Icon(Icons.arrow_forward, color: scheme.onSurfaceVariant),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Boutons « Précédent / Suivant » en bas de la frame ST-14.
class _NavigationRow extends StatelessWidget {
  const _NavigationRow({
    required this.index,
    required this.length,
    required this.onPrevious,
    required this.onNext,
  });

  final int index;
  final int length;
  final VoidCallback onPrevious;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: OutlinedButton.icon(
            onPressed: index > 0 ? onPrevious : null,
            icon: const Icon(Icons.arrow_back, size: 16),
            label: const Text('Précédent'),
            style: OutlinedButton.styleFrom(
              backgroundColor: Theme.of(context).colorScheme.surface,
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: OutlinedButton.icon(
            onPressed: index < length - 1 ? onNext : null,
            icon: const Icon(Icons.arrow_forward, size: 16),
            label: const Text('Suivant'),
            style: OutlinedButton.styleFrom(
              backgroundColor: Theme.of(context).colorScheme.surface,
            ),
          ),
        ),
      ],
    );
  }
}
