import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../domain/repositories/attempt_repository.dart';
import '../cubit/attempt_cubit.dart';
import '../cubit/attempt_state.dart';
import '../cubit/question_nav_cubit.dart';
import '../cubit/question_nav_state.dart';

/// ST-08 — Grille de navigation entre les questions d'une tentative.
///
/// Trois états par case : répondue (lime pâle), actuelle (noir cerné de
/// lime) et non répondue (gris clair). Le bouton « Remettre le devoir »
/// soumet la tentative via [AttemptCubit].
class QuestionGridScreen extends StatefulWidget {
  const QuestionGridScreen({
    super.key,
    required this.courseId,
    required this.quizId,
    this.index = 1,
    this.total = 20,
    this.remainingSec = 390,
    this.timerLabel,
    this.attemptCubit,
    this.navCubit,
    this.onOpenQuestion,
    this.onSubmitted,
  });

  final String courseId;
  final String quizId;
  final int index;
  final int total;
  final int remainingSec;
  final String? timerLabel;
  final AttemptCubit? attemptCubit;
  final QuestionNavCubit? navCubit;
  final ValueChanged<int>? onOpenQuestion;
  final VoidCallback? onSubmitted;

  @override
  State<QuestionGridScreen> createState() => _QuestionGridScreenState();
}

class _QuestionGridScreenState extends State<QuestionGridScreen> {
  late final AttemptCubit _attempt;
  late final QuestionNavCubit _nav;
  bool _ownsAttempt = false;
  bool _ownsNav = false;

  @override
  void initState() {
    super.initState();
    final injectedAttempt = widget.attemptCubit;
    if (injectedAttempt != null) {
      _attempt = injectedAttempt;
    } else {
      _ownsAttempt = true;
      _attempt = AttemptCubit(repository: getIt<AttemptRepository>());
    }
    final injectedNav = widget.navCubit;
    if (injectedNav != null) {
      _nav = injectedNav;
    } else {
      _ownsNav = true;
      _nav = QuestionNavCubit(total: widget.total, initialIndex: widget.index);
    }
    _nav.goTo(widget.index);
    if (_attempt.state is AttemptInitial) {
      _attempt.start(quizId: widget.quizId, courseId: widget.courseId);
    }
  }

  @override
  void dispose() {
    if (_ownsAttempt) _attempt.close();
    if (_ownsNav) _nav.close();
    super.dispose();
  }

  void _openQuestion(int index) {
    _nav.goTo(index);
    final callback = widget.onOpenQuestion;
    if (callback != null) {
      callback(index);
      return;
    }
    if (context.mounted) {
      context.push(
        '/courses/${widget.courseId}/quizzes/${widget.quizId}/attempt/'
        'questions/$index',
      );
    }
  }

  String get _timer {
    final label = widget.timerLabel;
    if (label != null) return label;
    final safe = widget.remainingSec < 0 ? 0 : widget.remainingSec;
    return '${(safe ~/ 60).toString().padLeft(2, '0')}:'
        '${(safe % 60).toString().padLeft(2, '0')}';
  }

  void _onAttemptState(AttemptState state) {
    if (state is AttemptFailure && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(state.failure.message)),
      );
    }
    if (state is AttemptSubmitted) {
      final callback = widget.onSubmitted;
      if (callback != null) {
        callback();
      } else if (context.mounted) {
        context.go('/submitted');
      }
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
          title: Image.asset(
            'assets/images/evalio-logo.png',
            height: 28,
            fit: BoxFit.contain,
          ),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(1),
            child: Divider(
                height: 1, color: Theme.of(context).colorScheme.outline),
          ),
        ),
        body: BlocListener<AttemptCubit, AttemptState>(
          listener: (context, state) => _onAttemptState(state),
          child: BlocBuilder<AttemptCubit, AttemptState>(
            builder: (context, attemptState) {
              if (attemptState is AttemptInitial ||
                  attemptState is AttemptStarting) {
                return const LoadingView(message: 'Chargement de la grille…');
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
              return BlocBuilder<QuestionNavCubit, QuestionNavState>(
                builder: (context, navState) => _buildContent(
                  context,
                  navState,
                  attemptState is AttemptSaving,
                ),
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
    bool submitting,
  ) {
    final theme = Theme.of(context);
    final current = navState.currentIndex;

    return SafeArea(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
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
                _TimerPill(label: _timer),
              ],
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 20),
            child: _Legend(),
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: theme.colorScheme.surface,
                  borderRadius: BorderRadius.circular(AppTheme.radiusCard),
                  border: Border.all(color: theme.colorScheme.outline),
                ),
                child: GridView.count(
                  crossAxisCount: 5,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  children: [
                    for (var i = 1; i <= navState.total; i++)
                      _QuestionCell(
                        number: i,
                        status: i == current
                            ? _CellStatus.current
                            : navState.isAnswered(i)
                                ? _CellStatus.answered
                                : _CellStatus.unanswered,
                        onTap: () => _openQuestion(i),
                      ),
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                FilledButton.icon(
                  onPressed: submitting ? null : () => _attempt.submit(),
                  icon: const Icon(Icons.arrow_forward, size: 18),
                  label: const Text('Remettre le devoir'),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(double.infinity, 52),
                  ),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () => _openQuestion(current),
                  icon: const Icon(Icons.chevron_left, size: 18),
                  label: Text('Retour à la question $current'),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(double.infinity, 48),
                    foregroundColor: theme.colorScheme.onSurface,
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

enum _CellStatus { answered, current, unanswered }

class _QuestionCell extends StatelessWidget {
  const _QuestionCell({
    required this.number,
    required this.status,
    required this.onTap,
  });

  final int number;
  final _CellStatus status;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final radius = BorderRadius.circular(12);
    final color = switch (status) {
      _CellStatus.current => AppColors.text,
      _CellStatus.answered => theme.colorScheme.primaryContainer,
      _CellStatus.unanswered => theme.colorScheme.surfaceContainerHighest,
    };
    final foreground = switch (status) {
      _CellStatus.current => AppColors.surface,
      _CellStatus.answered => theme.colorScheme.onPrimaryContainer,
      _CellStatus.unanswered => theme.colorScheme.onSurfaceVariant,
    };
    final border = switch (status) {
      _CellStatus.current => Border.all(color: AppColors.primary, width: 2),
      _CellStatus.answered => Border.all(color: theme.colorScheme.outline),
      _CellStatus.unanswered => Border.all(color: theme.colorScheme.outline),
    };

    return Material(
      color: color,
      borderRadius: radius,
      child: InkWell(
        onTap: onTap,
        borderRadius: radius,
        child: Container(
          alignment: Alignment.center,
          decoration: BoxDecoration(borderRadius: radius, border: border),
          child: Text(
            '$number',
            style: AppTheme.buttonStyle.copyWith(
              fontSize: 17,
              color: foreground,
            ),
          ),
        ),
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  const _Legend();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    const labelStyle = TextStyle(
      fontFamily: AppTheme.fontFamily,
      fontSize: 13,
      fontWeight: FontWeight.w400,
    );
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
        border: Border.all(color: theme.colorScheme.outline),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          const _LegendItem(
            color: AppColors.primary,
            label: 'Répondue',
            labelStyle: labelStyle,
          ),
          const _LegendItem(
            color: AppColors.text,
            label: 'Actuelle',
            labelStyle: labelStyle,
          ),
          _LegendItem(
            color: theme.colorScheme.surfaceContainerHighest,
            label: 'Non répondue',
            labelStyle: labelStyle,
            outlined: true,
          ),
        ],
      ),
    );
  }
}

class _LegendItem extends StatelessWidget {
  const _LegendItem({
    required this.color,
    required this.label,
    required this.labelStyle,
    this.outlined = false,
  });

  final Color color;
  final String label;
  final TextStyle labelStyle;
  final bool outlined;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 14,
          height: 14,
          decoration: BoxDecoration(
            color: outlined ? null : color,
            borderRadius: BorderRadius.circular(4),
            border: outlined
                ? Border.all(color: Theme.of(context).colorScheme.outline)
                : null,
          ),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: labelStyle.copyWith(
              color: Theme.of(context).colorScheme.onSurface),
        ),
      ],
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
