import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../../core/widgets/offline_banner.dart';
import '../../domain/repositories/course_repository.dart';
import '../bloc/course_list_bloc.dart';
import '../bloc/course_list_event.dart';
import '../bloc/course_list_state.dart';

/// Écran ST-01 : liste des cours (recherche, cache, états de chargement).
///
/// Le [CourseListBloc] est injecté via le constructeur (tests) ou créé à partir
/// du dépôt global (`getIt`) en production.
class CourseListScreen extends StatefulWidget {
  const CourseListScreen({super.key, this.bloc});

  final CourseListBloc? bloc;

  @override
  State<CourseListScreen> createState() => _CourseListScreenState();
}

class _CourseListScreenState extends State<CourseListScreen> {
  CourseListBloc? _injectedBloc;
  CourseListBloc? _ownBloc;

  CourseListBloc get _bloc =>
      _injectedBloc ??
      (_ownBloc ??= CourseListBloc(repository: getIt<CourseRepository>()));

  @override
  void initState() {
    super.initState();
    _injectedBloc = widget.bloc;
    _bloc.add(const CourseListRequested());
  }

  @override
  void dispose() {
    final ownBloc = _ownBloc;
    if (_injectedBloc == null && ownBloc != null) {
      ownBloc.close();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<CourseListBloc>.value(
      value: _bloc,
      child: const CourseListView(),
    );
  }
}

/// Vue du screen : chargement, liste, recherche, bannière cache, état vide.
class CourseListView extends StatefulWidget {
  const CourseListView({super.key});

  @override
  State<CourseListView> createState() => _CourseListViewState();
}

class _CourseListViewState extends State<CourseListView> {
  static const Duration _searchDebounce = Duration(milliseconds: 300);

  final TextEditingController _searchController = TextEditingController();
  Timer? _debounce;

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(_searchDebounce, () {
      final search = value.trim();
      context.read<CourseListBloc>().add(
            CourseListRequested(search: search.isEmpty ? null : search),
          );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Mes cours')),
      body: BlocBuilder<CourseListBloc, CourseListState>(
        builder: (context, state) {
          if (state is CourseListError) {
            return Center(
              child: ErrorView(
                message: state.failure.message,
                onRetry: () => context.read<CourseListBloc>().add(
                      const CourseListRequested(),
                    ),
              ),
            );
          }

          if (state is! CourseListLoaded) {
            return const Center(
              child: LoadingView(message: 'Chargement des cours'),
            );
          }

          final loaded = state;
          return Column(
            children: [
              if (loaded.fromCache) const OfflineBanner(),
              Padding(
                padding: const EdgeInsets.all(16),
                child: TextField(
                  controller: _searchController,
                  onChanged: _onSearchChanged,
                  decoration: const InputDecoration(
                    labelText: 'Rechercher un cours',
                    hintText: 'Rechercher un cours',
                    prefixIcon: Icon(Icons.search),
                  ),
                ),
              ),
              Expanded(
                child: loaded.courses.isEmpty
                    ? EmptyView(
                        icon: Icons.school_outlined,
                        title: 'Aucun cours',
                        subtitle:
                            'Rejoignez un cours avec le code donne par votre professeur.',
                        actionLabel: 'Rejoindre un cours',
                        onAction: () => context.push('/courses/join'),
                      )
                    : ListView.builder(
                        itemCount: loaded.courses.length,
                        itemBuilder: (context, index) {
                          final course = loaded.courses[index];
                          final theme = Theme.of(context);
                          return Card(
                            child: ListTile(
                              leading: Icon(
                                Icons.school_outlined,
                                color: theme.colorScheme.primary,
                                size: 32,
                              ),
                              title: Text(
                                course.title,
                                style: theme.textTheme.titleMedium?.copyWith(
                                  color: theme.colorScheme.onSurface,
                                ),
                              ),
                              subtitle: Column(
                                mainAxisSize: MainAxisSize.min,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (course.code != null &&
                                      course.code!.isNotEmpty)
                                    Text(
                                      'Code : ${course.code}',
                                      style:
                                          theme.textTheme.bodySmall?.copyWith(
                                        color:
                                            theme.colorScheme.onSurfaceVariant,
                                      ),
                                    ),
                                  Text(
                                    'Code de participation : ${course.joinCode}',
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ),
                              trailing: IconButton(
                                icon: const Icon(Icons.quiz_outlined),
                                tooltip: 'Voir les quizzes',
                                onPressed: () => context.push(
                                  '/courses/${course.id}/quizzes',
                                ),
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ],
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/courses/join'),
        icon: const Icon(Icons.add),
        label: const Text('Rejoindre un cours'),
      ),
    );
  }
}
