import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../../core/widgets/pending_badge.dart';
import '../../domain/entities/attempt.dart';
import '../../domain/repositories/attempt_repository.dart';
import '../cubit/attempt_cubit.dart';
import '../cubit/attempt_state.dart';
import '../cubit/question_nav_cubit.dart';
import '../cubit/question_nav_state.dart';

/// Type de question affichée par [QuestionScreen].
enum QuestionKind { choice, written }

/// ST-06 (choix multiple) et ST-07 (réponse écrite) dans un seul écran.
///
/// Les libellés par défaut reproduisent les frames Figma livrées ; l'API ne
/// fournit pas encore de questions, mais tous les paramètres sont
/// surchargeables. La logique métier reste dans [AttemptCubit] et le parcours
/// local dans [QuestionNavCubit].
class QuestionScreen extends StatefulWidget {
  const QuestionScreen({
    super.key,
    required this.courseId,
    required this.quizId,
    required this.index,
    this.kind = QuestionKind.choice,
    this.total = 20,
    this.title,
    this.options = const <String>[],
    this.maxLength = 10000,
    this.remainingSec = 761,
    this.timerLabel,
    this.attemptCubit,
    this.navCubit,
    this.onNavigate,
    this.onOpenGrid,
  });

  final String courseId;
  final String quizId;

  /// Numéro de la question (1-based), provenant de la route `:index`.
  final int index;
  final int total;
  final QuestionKind kind;
  final String? title;
  final List<String> options;
  final int maxLength;
  final int remainingSec;
  final String? timerLabel;

  /// Injection pour les tests et le partage via le router.
  final AttemptCubit? attemptCubit;
  final QuestionNavCubit? navCubit;
  final ValueChanged<int>? onNavigate;
  final ValueChanged<int>? onOpenGrid;

  @override
  State<QuestionScreen> createState() => _QuestionScreenState();
}

class _QuestionScreenState extends State<QuestionScreen> {
  late final AttemptCubit _attempt;
  late final QuestionNavCubit _nav;
  final TextEditingController _controller = TextEditingController();
  int _seq = 1;
  int _lastSavedIndex = 1;
  bool _ownsAttempt = false;
  bool _ownsNav = false;

  static const List<String> _choiceOptions = <String>[
    'Présentation',
    'Domaine',
    'Données',
  ];

  AttemptCubit get _attemptOrCreate {
    final injected = widget.attemptCubit;
    if (injected != null) return injected;
    _ownsAttempt = true;
    return AttemptCubit(repository: getIt<AttemptRepository>());
  }

  @override
  void initState() {
    super.initState();
    _attempt = _attemptOrCreate;
    final injectedNav = widget.navCubit;
    if (injectedNav != null) {
      _nav = injectedNav;
    } else {
      _ownsNav = true;
      _nav = QuestionNavCubit(total: widget.total, initialIndex: widget.index);
    }
    _lastSavedIndex = widget.index;
    _nav.goTo(widget.index);
    if (_attempt.state is AttemptInitial) {
      _attempt.start(quizId: widget.quizId, courseId: widget.courseId);
    }
    final existing = _nav.state.answerOf(widget.index);
    if (widget.kind == QuestionKind.written &&
        existing != null &&
        existing.text.isNotEmpty) {
      _controller.text = existing.text;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    if (_ownsAttempt) _attempt.close();
    if (_ownsNav) _nav.close();
    super.dispose();
  }

  String get _questionTitle {
    final custom = widget.title;
    if (custom != null && custom.isNotEmpty) return custom;
    final fromApi = _questionAt(_nav.state.currentIndex);
    if (fromApi != null && fromApi.text.isNotEmpty) return fromApi.text;
    if (widget.kind == QuestionKind.written) {
      return "Expliquez le rôle d'un Bloc dans la couche présentation.";
    }
    return 'Quelle couche contient les règles métier ?';
  }

  String get _timer =>
      widget.timerLabel ?? _formatDuration(widget.remainingSec);

  String _formatDuration(int seconds) {
    final safe = seconds < 0 ? 0 : seconds;
    final minutes = safe ~/ 60;
    final rest = safe % 60;
    return '${minutes.toString().padLeft(2, '0')}:'
        '${rest.toString().padLeft(2, '0')}';
  }

  String _formatCount(int value) {
    return value.toString().replaceAllMapped(
          RegExp(r'\B(?=(\d{3})+(?!\d))'),
          (match) => ' ',
        );
  }

  Attempt? get _currentAttempt {
    final state = _attempt.state;
    if (state is AttemptReady) return state.attempt;
    if (state is AttemptSaving) return state.attempt;
    if (state is AttemptSaved) return state.attempt;
    return null;
  }

  /// La question vient de la tentative démarrée côté serveur : son identifiant
  /// est un ObjectId valide, attendu par `POST /attempts/:id/answers`.
  AttemptQuestion? _questionAt(int index) => _currentAttempt?.questionAt(index);

  String _optionId(AttemptQuestion? question, String label) {
    if (question == null) return label;
    for (final option in question.options) {
      if (option.text == label) return option.id;
    }
    return label;
  }

  /// Sauvegarde via le cubit métier : aucune écriture réseau ici.
  void _save({List<String>? optionIds, String? text}) {
    final attempt = _currentAttempt;
    if (attempt == null) return;

    _lastSavedIndex = _nav.state.currentIndex;
    final question = _questionAt(_lastSavedIndex);
    _attempt.saveAnswer(
      attemptId: attempt.id,
      questionId: question?.id,
      selectedOptionIds:
          optionIds?.map((label) => _optionId(question, label)).toList(),
      text: text,
      clientSeq: _seq++,
    );
  }

  void _selectOption(String option) {
    final index = _nav.state.currentIndex;
    _nav.selectOption(index, option);
    _save(optionIds: <String>[option]);
  }

  void _onTextChanged(String text) {
    final index = _nav.state.currentIndex;
    _nav.writeText(index, text);
    final trimmed = text.trim();
    _save(text: trimmed.isEmpty ? null : trimmed);
  }

  void _retry() {
    final answer = _nav.state.answerOf(_nav.state.currentIndex);
    if (answer == null || !answer.isAnswered) return;
    if (answer.selectedOptionId != null) {
      _save(optionIds: <String>[answer.selectedOptionId!]);
    } else {
      final text = answer.text.trim();
      _save(text: text.isEmpty ? null : text);
    }
  }

  void _navigateTo(int target) {
    _nav.goTo(target);
    final callback = widget.onNavigate;
    if (callback != null) {
      callback(target);
      return;
    }
    if (context.mounted) {
      context.go(
        '/courses/${widget.courseId}/quizzes/${widget.quizId}/attempt/'
        'questions/$target',
      );
    }
  }

  void _openGrid() {
    final current = _nav.state.currentIndex;
    final callback = widget.onOpenGrid;
    if (callback != null) {
      callback(current);
      return;
    }
    if (context.mounted) {
      context.push(
        '/courses/${widget.courseId}/quizzes/${widget.quizId}/attempt/'
        'grid?current=$current',
      );
    }
  }

  void _onAttemptState(AttemptState state) {
    if (state is AttemptSaved) {
      _nav.markSaved(_lastSavedIndex);
    } else if (state is AttemptFailure) {
      _nav.markPending(_lastSavedIndex);
      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(state.failure.message)));
      }
    } else if (state is AttemptSubmitted && context.mounted) {
      context.go('/submitted');
    }
  }

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider<AttemptCubit>.value(value: _attempt),
        BlocProvider<QuestionNavCubit>.value(value: _nav),
      ],
      child: Scaffold(
        appBar: AppBar(
          automaticallyImplyLeading: false,
          toolbarHeight: 72,
          titleSpacing: 20,
          title: const BrandLogo(height: 28),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(1),
            child: Divider(
              height: 1,
              color: Theme.of(context).colorScheme.outline,
            ),
          ),
        ),
        body: BlocListener<AttemptCubit, AttemptState>(
          listener: (context, state) => _onAttemptState(state),
          child: BlocBuilder<AttemptCubit, AttemptState>(
            builder: (context, attemptState) {
              if (attemptState is AttemptInitial ||
                  attemptState is AttemptStarting) {
                return const LoadingView(message: 'Chargement de la question…');
              }
              if (attemptState is AttemptFailure) {
                return ErrorView(
                  message: attemptState.failure.message,
                  onRetry: () => _attempt.start(
                    quizId: widget.quizId,
                    courseId: widget.courseId,
                  ),
                );
              }
              final saving = attemptState is AttemptSaving;
              return BlocBuilder<QuestionNavCubit, QuestionNavState>(
                builder: (context, navState) =>
                    _buildContent(context, navState, saving),
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _buildContent(
    BuildContext context,
    QuestionNavState navState,
    bool saving,
  ) {
    final theme = Theme.of(context);
    final current = navState.currentIndex;
    final question = _questionAt(current);
    final options = widget.options.isNotEmpty
        ? widget.options
        : question != null && question.options.isNotEmpty
            ? question.options.map((option) => option.text).toList()
            : _choiceOptions;
    final written =
        widget.kind == QuestionKind.written || question?.type == 'written';

    return SafeArea(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
            child: Row(
              children: [
                Text(
                  '$current / ${navState.total}',
                  style: AppTheme.titleStyle.copyWith(
                    fontSize: 22,
                    letterSpacing: -0.4,
                    color: theme.colorScheme.onSurface,
                  ),
                ),
                const Spacer(),
                _StatusBadge(navState: navState, saving: saving),
                const SizedBox(width: 8),
                _TimerPill(label: _timer),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(AppTheme.radiusButton),
              child: SizedBox(
                height: 6,
                child: LinearProgressIndicator(
                  value: current / navState.total,
                  backgroundColor: AppColors.outline,
                  color: AppColors.primary,
                  minHeight: 6,
                ),
              ),
            ),
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _QuestionCard(title: _questionTitle),
                  const SizedBox(height: 16),
                  if (!written)
                    for (final option in options)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _OptionCard(
                          label: option,
                          selected:
                              navState.answerOf(current)?.selectedOptionId ==
                                  option,
                          onTap: () => _selectOption(option),
                        ),
                      )
                  else ...[
                    _WrittenAnswerField(
                      controller: _controller,
                      maxLength: widget.maxLength,
                      counterLabel:
                          '${navState.answerOf(current)?.text.length ?? 0} / '
                          '${_formatCount(widget.maxLength)}',
                      onChanged: _onTextChanged,
                    ),
                    if (navState.pendingCount > 0) ...[
                      const SizedBox(height: 12),
                      _PendingWarning(count: navState.pendingCount),
                    ],
                  ],
                ],
              ),
            ),
          ),
          _BottomBar(
            onPrevious: current > 1 ? () => _navigateTo(current - 1) : null,
            onNext: current < navState.total
                ? () => _navigateTo(current + 1)
                : null,
            onGrid: _openGrid,
            onRetry:
                widget.kind == QuestionKind.written && navState.pendingCount > 0
                    ? _retry
                    : null,
          ),
        ],
      ),
    );
  }
}

/// Badge de statut : « Enregistré », « Enregistrement… » ou « N en attente ».
class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.navState, required this.saving});

  final QuestionNavState navState;
  final bool saving;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    if (navState.pendingCount > 0) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: AppColors.warningContainer,
          borderRadius: BorderRadius.circular(AppTheme.radiusButton),
          border: Border.all(color: AppColors.warning),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.schedule, size: 15, color: AppColors.warning),
            const SizedBox(width: 6),
            Text(
              '${navState.pendingCount} en attente',
              style: AppTheme.fieldLabelStyle.copyWith(
                fontSize: 12,
                letterSpacing: 0,
                color: AppColors.warning,
              ),
            ),
          ],
        ),
      );
    }
    if (saving) return const PendingBadge(pending: true);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: theme.colorScheme.primaryContainer,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.check,
            size: 15,
            color: theme.colorScheme.onPrimaryContainer,
          ),
          const SizedBox(width: 6),
          Text(
            'Enregistré',
            style: AppTheme.fieldLabelStyle.copyWith(
              fontSize: 12,
              letterSpacing: 0,
              color: theme.colorScheme.onPrimaryContainer,
            ),
          ),
        ],
      ),
    );
  }
}

class _TimerPill extends StatelessWidget {
  const _TimerPill({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
        border: Border.all(color: theme.colorScheme.outline),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.schedule,
            size: 16,
            color: theme.colorScheme.onSurfaceVariant,
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: AppTheme.buttonStyle.copyWith(
              fontSize: 14,
              color: theme.colorScheme.onSurface,
            ),
          ),
        ],
      ),
    );
  }
}

class _QuestionCard extends StatelessWidget {
  const _QuestionCard({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        border: Border.all(color: theme.colorScheme.outline),
      ),
      child: Text(
        title,
        style: AppTheme.titleStyle.copyWith(
          fontSize: 19,
          letterSpacing: -0.3,
          color: theme.colorScheme.onSurface,
        ),
      ),
    );
  }
}

class _OptionCard extends StatelessWidget {
  const _OptionCard({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final radius = BorderRadius.circular(16);
    return Material(
      color: selected
          ? theme.colorScheme.primaryContainer
          : theme.colorScheme.surface,
      borderRadius: radius,
      child: InkWell(
        onTap: onTap,
        borderRadius: radius,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 17),
          decoration: BoxDecoration(
            borderRadius: radius,
            border: Border.all(
              color: selected
                  ? theme.colorScheme.primary
                  : theme.colorScheme.outline,
              width: selected ? 2 : 1,
            ),
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  label,
                  style: AppTheme.subtitleStyle.copyWith(
                    fontSize: 16,
                    color: selected
                        ? theme.colorScheme.onPrimaryContainer
                        : theme.colorScheme.onSurface,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Icon(
                selected
                    ? Icons.radio_button_checked
                    : Icons.radio_button_unchecked,
                size: 22,
                color: selected
                    ? theme.colorScheme.primary
                    : theme.colorScheme.outline,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _WrittenAnswerField extends StatelessWidget {
  const _WrittenAnswerField({
    required this.controller,
    required this.maxLength,
    required this.counterLabel,
    required this.onChanged,
  });

  final TextEditingController controller;
  final int maxLength;
  final String counterLabel;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: theme.colorScheme.outline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          TextField(
            controller: controller,
            onChanged: onChanged,
            maxLines: 7,
            maxLength: maxLength,
            buildCounter: (
              context, {
              required currentLength,
              required isFocused,
              required maxLength,
            }) =>
                const SizedBox.shrink(),
            decoration: InputDecoration.collapsed(
              hintText: 'Votre réponse',
              hintStyle: AppTheme.subtitleStyle.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            style: AppTheme.subtitleStyle.copyWith(
              fontSize: 15,
              color: theme.colorScheme.onSurface,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            counterLabel,
            style: AppTheme.subtitleStyle.copyWith(
              fontSize: 13,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class _PendingWarning extends StatelessWidget {
  const _PendingWarning({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    final noun = count > 1 ? 'réponses non envoyées' : 'réponse non envoyée';
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.warningContainer,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.warning),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline, size: 18, color: AppColors.warning),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              '$count $noun. Nouvelle tentative.',
              style: AppTheme.subtitleStyle.copyWith(
                fontSize: 13,
                color: AppColors.warning,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _BottomBar extends StatelessWidget {
  const _BottomBar({
    required this.onPrevious,
    required this.onNext,
    required this.onGrid,
    this.onRetry,
  });

  final VoidCallback? onPrevious;
  final VoidCallback? onNext;
  final VoidCallback onGrid;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
      child: Wrap(
        alignment: WrapAlignment.spaceBetween,
        spacing: 8,
        runSpacing: 8,
        children: [
          OutlinedButton.icon(
            onPressed: onPrevious,
            icon: const Icon(Icons.chevron_left, size: 18),
            label: const Text('Précédent'),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(110, 48),
              foregroundColor: theme.colorScheme.onSurface,
            ),
          ),
          if (onRetry != null)
            OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh, size: 18),
              label: const Text('Réessayer'),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(110, 48),
                foregroundColor: theme.colorScheme.onSurface,
              ),
            )
          else
            OutlinedButton(
              onPressed: onGrid,
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(56, 48),
                padding: EdgeInsets.zero,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: theme.colorScheme.outline),
                ),
              ),
              child: const Icon(Icons.grid_view),
            ),
          FilledButton.icon(
            onPressed: onNext,
            icon: const Icon(Icons.chevron_right, size: 18),
            label: const Text('Suivant'),
            style: FilledButton.styleFrom(
              minimumSize: const Size(110, 48),
            ),
          ),
        ],
      ),
    );
  }
}
