import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../domain/repositories/quiz_repository.dart';
import '../cubit/quiz_list_cubit.dart';
import '../cubit/quiz_list_state.dart';

/// Écran liste des quizzes d'un cours (ST-05 simplifié).
class QuizListScreen extends StatefulWidget {
  const QuizListScreen({super.key, required this.courseId, this.cubit});

  final String courseId;
  final QuizListCubit? cubit;

  @override
  State<QuizListScreen> createState() => _QuizListScreenState();
}

class _QuizListScreenState extends State<QuizListScreen> {
  QuizListCubit? _injected;
  QuizListCubit? _own;

  QuizListCubit get _cubit =>
      _injected ??
      (_own ??= QuizListCubit(repository: getIt<QuizRepository>()));

  @override
  void initState() {
    super.initState();
    _injected = widget.cubit;
    _cubit.load(widget.courseId);
  }

  @override
  void dispose() {
    if (_injected == null) _own?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<QuizListCubit>.value(
      value: _cubit,
      child: Scaffold(
        appBar: AppBar(
            title: const Text('Quizzes'), actions: const [TopBarActions()]),
        body: BlocBuilder<QuizListCubit, QuizListState>(
          builder: (context, state) {
            if (state is QuizListInitial || state is QuizListLoading) {
              return const LoadingView(message: 'Chargement des quizzes…');
            }
            if (state is QuizListFailure) {
              return ErrorView(
                message: state.failure.message,
                onRetry: () => _cubit.load(widget.courseId),
              );
            }
            final quizzes = (state as QuizListLoaded).quizzes;
            if (quizzes.isEmpty) {
              return const EmptyView(
                icon: Icons.quiz_outlined,
                title: 'Aucun quiz',
                subtitle: 'Ce cours n\'a pas encore de quiz publié.',
              );
            }
            return ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: quizzes.length,
              itemBuilder: (context, index) {
                final quiz = quizzes[index];
                return Card(
                  child: ListTile(
                    leading: const Icon(Icons.quiz),
                    title: Text(quiz.title),
                    subtitle: Text(quiz.status),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push(
                      '/courses/${widget.courseId}/quizzes/${quiz.id}/rules',
                    ),
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }
}
