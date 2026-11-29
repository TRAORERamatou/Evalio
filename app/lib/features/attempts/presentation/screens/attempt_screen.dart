import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../focus/domain/focus_monitor.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../../core/widgets/pending_badge.dart';
import '../../domain/entities/attempt.dart';
import '../../domain/repositories/attempt_repository.dart';
import '../cubit/attempt_cubit.dart';
import '../cubit/attempt_state.dart';

/// Écran de tentative minimale (ST-06/ST-07 simplifiés).
///
/// L'API ne fournit pas encore de questions ni d'endpoint /submit :
/// on démarre une tentative, on sauvegarde une réponse et on soumet localement.
class AttemptScreen extends StatefulWidget {
  const AttemptScreen({
    super.key,
    required this.courseId,
    required this.quizId,
    this.cubit,
  });

  final String courseId;
  final String quizId;
  final AttemptCubit? cubit;

  @override
  State<AttemptScreen> createState() => _AttemptScreenState();
}

class _AttemptScreenState extends State<AttemptScreen> {
  AttemptCubit? _injected;
  AttemptCubit? _own;

  final TextEditingController _answerController = TextEditingController();
  String? _selectedOption;
  int _seq = 1;

  AttemptCubit get _cubit =>
      _injected ??
      (_own ??= AttemptCubit(repository: getIt<AttemptRepository>()));

  @override
  void initState() {
    super.initState();
    _injected = widget.cubit;
    // FLAG_SECURE uniquement pendant la tentative (pas sur les autres écrans).
    getIt<FocusMonitor>().setSecure(true);
    // Le cubit peut être partagé avec les écrans questions/grille via le
    // shell du router : on ne redémarre pas une tentative déjà en cours.
    if (_cubit.state is AttemptInitial) {
      _cubit.start(quizId: widget.quizId, courseId: widget.courseId);
    }
  }

  @override
  void dispose() {
    getIt<FocusMonitor>().setSecure(false);
    _answerController.dispose();
    if (_injected == null) _own?.close();
    super.dispose();
  }

  String _optionId(AttemptQuestion? question, String label) {
    if (question == null) return label;
    for (final option in question.options) {
      if (option.text == label) return option.id;
    }
    return label;
  }

  void _save(Attempt attempt) {
    final question = attempt.questionAt(1);
    _cubit.saveAnswer(
      attemptId: attempt.id,
      questionId: question?.id,
      selectedOptionIds: _selectedOption == null
          ? null
          : <String>[_optionId(question, _selectedOption!)],
      text: _answerController.text.trim().isEmpty
          ? null
          : _answerController.text.trim(),
      clientSeq: _seq++,
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<AttemptCubit>.value(
      value: _cubit,
      child: Scaffold(
        appBar: AppBar(title: const Text('Tentative')),
        body: BlocListener<AttemptCubit, AttemptState>(
          listener: (context, state) {
            if (state is AttemptSubmitted) context.go('/submitted');
            if (state is AttemptFailure) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.failure.message)),
              );
            }
          },
          child: BlocBuilder<AttemptCubit, AttemptState>(
            builder: (context, state) {
              if (state is AttemptStarting || state is AttemptInitial) {
                return const LoadingView(message: 'Démarrage de la tentative…');
              }
              if (state is AttemptFailure) {
                return ErrorView(
                  message: state.failure.message,
                  onRetry: () => _cubit.start(
                    quizId: widget.quizId,
                    courseId: widget.courseId,
                  ),
                );
              }
              if (state is AttemptSubmitted) {
                return Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.check_circle,
                        size: 64,
                        color: Theme.of(context).colorScheme.primary,
                      ),
                      const SizedBox(height: 16),
                      const Text('Tentative soumise'),
                    ],
                  ),
                );
              }

              Attempt attempt;
              bool saving = false;
              if (state is AttemptReady) {
                attempt = state.attempt;
              } else if (state is AttemptSaving) {
                attempt = state.attempt;
                saving = true;
              } else if (state is AttemptSaved) {
                attempt = state.attempt;
              } else {
                return const LoadingView();
              }

              final theme = Theme.of(context);
              final question = attempt.questionAt(1);
              final options = question != null && question.options.isNotEmpty
                  ? question.options.map((option) => option.text).toList()
                  : const <String>['A', 'B', 'C'];
              return SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Text('Question 1', style: theme.textTheme.titleMedium),
                        const Spacer(),
                        PendingBadge(pending: saving),
                      ],
                    ),
                    const SizedBox(height: 8),
                    const Text('Choisissez une réponse ou écrivez la vôtre.'),
                    const SizedBox(height: 16),
                    Column(
                      children: [
                        for (final option in options)
                          ListTile(
                            title: Text(
                              question == null ? 'Option $option' : option,
                            ),
                            leading: Icon(
                              _selectedOption == option
                                  ? Icons.radio_button_checked
                                  : Icons.radio_button_unchecked,
                              color: _selectedOption == option
                                  ? Theme.of(context).colorScheme.primary
                                  : null,
                            ),
                            onTap: () =>
                                setState(() => _selectedOption = option),
                          ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: _answerController,
                      decoration: const InputDecoration(
                        labelText: 'Votre réponse écrite',
                        border: OutlineInputBorder(),
                      ),
                      maxLines: 3,
                    ),
                    const SizedBox(height: 24),
                    FilledButton.icon(
                      onPressed: saving ? null : () => _save(attempt),
                      icon: const Icon(Icons.save_outlined),
                      label: const Text('Enregistrer la réponse'),
                    ),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: () => _cubit.submit(),
                      icon: const Icon(Icons.send_outlined),
                      label: const Text('Soumettre'),
                    ),
                    const SizedBox(height: 16),
                    // Accès aux écrans ST-06/ST-07 et ST-08.
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => context.push(
                              '/courses/${widget.courseId}/quizzes/'
                              '${widget.quizId}/attempt/questions/1',
                            ),
                            icon: const Icon(Icons.quiz_outlined),
                            label: const Text('Question 1'),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => context.push(
                              '/courses/${widget.courseId}/quizzes/'
                              '${widget.quizId}/attempt/grid?current=1',
                            ),
                            icon: const Icon(Icons.grid_view),
                            label: const Text('Grille'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'Statut : ${attempt.status} · Sorties : ${attempt.exitCount}',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
