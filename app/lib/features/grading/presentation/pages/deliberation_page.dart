import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../bloc/grading_bloc.dart';
import '../bloc/grading_event.dart';
import '../bloc/grading_state.dart';

/// Écran de délibération et de publication des résultats (T27).
class DeliberationPage extends StatelessWidget {
  final String quizId;

  const DeliberationPage({super.key, required this.quizId});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Délibération et publication')),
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
              return const LoadingView(message: 'Chargement du bilan...');
            case GradingEmpty():
              return const EmptyView(
                icon: Icons.fact_check_outlined,
                title: 'Aucune copie à délibérer',
              );
            case GradingError(:final message):
              return ErrorView(
                message: message,
                onRetry: () => context
                    .read<GradingBloc>()
                    .add(GradingLoadRequested(quizId)),
              );
            case GradingLoaded():
              final canDeliberate =
                  !state.isSaving && !state.isDeliberated && state.ungradedCount == 0;
              final canRelease =
                  !state.isSaving && state.isDeliberated && !state.isReleased;
              return Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'État de la correction',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 8),
                            Text('Copies totales : ${state.items.length}'),
                            Text('Restantes à noter : ${state.ungradedCount}'),
                            Text(
                              'Délibéré : ${state.isDeliberated ? 'Oui' : 'Non'}',
                            ),
                            Text(
                              'Publié : ${state.isReleased ? 'Oui' : 'Non'}',
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      height: 48,
                      child: FilledButton.icon(
                        onPressed: canDeliberate
                            ? () => context
                                .read<GradingBloc>()
                                .add(GradingDeliberateRequested(quizId))
                            : null,
                        icon: const Icon(Icons.gavel_outlined),
                        label: const Text('Délibérer le quiz'),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      height: 48,
                      child: FilledButton.tonalIcon(
                        onPressed: canRelease
                            ? () => context
                                .read<GradingBloc>()
                                .add(GradingReleaseRequested(quizId))
                            : null,
                        icon: const Icon(Icons.publish_outlined),
                        label: const Text('Publier les résultats'),
                      ),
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
