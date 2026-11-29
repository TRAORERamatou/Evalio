import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../bloc/grading_bloc.dart';
import '../bloc/grading_event.dart';
import '../bloc/grading_state.dart';

/// Écran de correction des réponses écrites (T27).
class GradingPage extends StatefulWidget {
  final String quizId;

  const GradingPage({super.key, required this.quizId});

  @override
  State<GradingPage> createState() => _GradingPageState();
}

class _GradingPageState extends State<GradingPage> {
  final _pointsController = TextEditingController();
  final _commentController = TextEditingController();
  final _reasonController = TextEditingController();
  String? _loadedKey;

  @override
  void dispose() {
    _pointsController.dispose();
    _commentController.dispose();
    _reasonController.dispose();
    super.dispose();
  }

  void _syncControllers(GradingLoaded state) {
    final item = state.currentItem;
    final key = '${item.attemptId}:${item.questionId}';
    if (_loadedKey == key) return;
    _loadedKey = key;
    _pointsController.text = item.awardedHundredths != null
        ? (item.awardedHundredths! / 100).toStringAsFixed(2)
        : '';
    _commentController.text = item.comment ?? '';
    _reasonController.clear();
  }

  void _save(GradingLoaded state) {
    final item = state.currentItem;
    final parsed = double.tryParse(_pointsController.text.replaceAll(',', '.'));
    if (parsed == null || parsed < 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Entrez une note numérique valide.')),
      );
      return;
    }
    final hundredths = (parsed * 100).round();
    if (hundredths > item.maxPointsHundredths) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'La note ne peut pas dépasser ${(item.maxPointsHundredths / 100).toStringAsFixed(2)}.',
          ),
        ),
      );
      return;
    }

    context.read<GradingBloc>().add(
          GradingGradeSaved(
            attemptId: item.attemptId,
            questionId: item.questionId,
            awardedHundredths: hundredths,
            comment: _commentController.text.trim().isEmpty
                ? null
                : _commentController.text.trim(),
            reason: _reasonController.text.trim().isEmpty
                ? null
                : _reasonController.text.trim(),
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Correction'),
        actions: [
          TextButton.icon(
            onPressed: () =>
                context.push('/quizzes/${widget.quizId}/deliberate'),
            icon: const Icon(Icons.fact_check_outlined),
            label: const Text('Délibérer'),
          ),
        ],
      ),
      body: BlocConsumer<GradingBloc, GradingState>(
        listener: (context, state) {
          if (state is GradingLoaded) {
            if (state.actionError != null) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.actionError!)),
              );
            } else if (state.actionMessage != null) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(state.actionMessage!)),
              );
            }
          }
        },
        builder: (context, state) {
          switch (state) {
            case GradingInitial():
            case GradingLoading():
              return const LoadingView(message: 'Chargement des copies...');
            case GradingEmpty():
              return const EmptyView(
                icon: Icons.assignment_turned_in_outlined,
                title: 'Nothing left to grade',
                subtitle: 'Toutes les réponses écrites ont été corrigées.',
              );
            case GradingError(:final message):
              return ErrorView(
                message: message,
                onRetry: () => context
                    .read<GradingBloc>()
                    .add(GradingLoadRequested(widget.quizId)),
              );
            case GradingLoaded():
              _syncControllers(state);
              final item = state.currentItem;
              final maxPoints =
                  (item.maxPointsHundredths / 100).toStringAsFixed(2);
              return SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${item.studentName} (${state.currentIndex + 1}/${state.items.length})',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        Chip(
                          label: Text(
                            item.isGraded ? 'Corrigée' : 'À corriger',
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      item.questionLabel,
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: 8),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Text(
                          item.answerText.isEmpty
                              ? '(Aucune réponse)'
                              : item.answerText,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: _pointsController,
                      keyboardType:
                          const TextInputType.numberWithOptions(decimal: true),
                      decoration: InputDecoration(
                        labelText: 'Points / $maxPoints',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _commentController,
                      maxLines: 3,
                      decoration: const InputDecoration(
                        labelText: 'Commentaire (optionnel)',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    if (state.isDeliberated || state.isReleased) ...[
                      const SizedBox(height: 12),
                      TextField(
                        controller: _reasonController,
                        decoration: const InputDecoration(
                          labelText: 'Motif de révision (obligatoire)',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: SizedBox(
                            height: 48,
                            child: OutlinedButton(
                              onPressed: state.currentIndex > 0
                                  ? () => context.read<GradingBloc>().add(
                                        GradingItemSelected(
                                          state.currentIndex - 1,
                                        ),
                                      )
                                  : null,
                              child: const Text('Précédent'),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: SizedBox(
                            height: 48,
                            child: FilledButton(
                              onPressed:
                                  state.isSaving ? null : () => _save(state),
                              child: Text(
                                state.isSaving
                                    ? 'Enregistrement...'
                                    : 'Enregistrer',
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: SizedBox(
                            height: 48,
                            child: OutlinedButton(
                              onPressed:
                                  state.currentIndex + 1 < state.items.length
                                      ? () => context.read<GradingBloc>().add(
                                            GradingItemSelected(
                                              state.currentIndex + 1,
                                            ),
                                          )
                                      : null,
                              child: const Text('Suivant'),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              );
          }
        },
      ),
    );
  }
}
