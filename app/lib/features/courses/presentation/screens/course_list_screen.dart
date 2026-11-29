import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';
import '../../../../core/widgets/offline_banner.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../domain/entities/course.dart';
import '../../domain/repositories/course_repository.dart';
import '../bloc/course_list_bloc.dart';
import '../bloc/course_list_event.dart';
import '../bloc/course_list_state.dart';

/// Écran ST-01 : « Mes cours » — logo, recherche, filtres et cartes cours.
///
/// Le [CourseListBloc] est injecté via le constructeur (tests) ou créé à partir
/// du dépôt global (`getIt`) en production. La navigation (bottom nav) est
/// gérée par le shell de l'application : aucun onglet n'est dessiné ici.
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

/// Filtre local des cartes (aucun bloc supplémentaire nécessaire).
enum _CourseFilter { all, open, result }

/// État affiché sur une carte, dérivé des champs disponibles de [Course].
enum _CourseStatus { open, resting, result }

/// Données de présentation d'une carte cours.
class _CoursePresentation {
  const _CoursePresentation({
    required this.status,
    required this.subtitle,
    required this.actionLabel,
    required this.icon,
  });

  final _CourseStatus status;
  final String subtitle;
  final String actionLabel;
  final IconData icon;
}

class _CourseListViewState extends State<CourseListView> {
  static const Duration _searchDebounce = Duration(milliseconds: 300);

  final TextEditingController _searchController = TextEditingController();
  Timer? _debounce;
  _CourseFilter _filter = _CourseFilter.all;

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

  void _setFilter(_CourseFilter filter) => setState(() => _filter = filter);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        toolbarHeight: 72,
        title: const BrandLogo(height: 34),
        actions: const [TopBarActions()],
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'join-course-fab',
        backgroundColor: theme.colorScheme.primary,
        foregroundColor: theme.colorScheme.onPrimary,
        shape: const StadiumBorder(),
        onPressed: () => context.push('/courses/join'),
        icon: const Icon(Icons.add),
        label: const Text('Rejoindre un cours'),
      ),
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

          return _buildLoaded(context, state, theme);
        },
      ),
    );
  }

  Widget _buildLoaded(
    BuildContext context,
    CourseListLoaded loaded,
    ThemeData theme,
  ) {
    final presentations = <_CoursePresentation>[
      for (final course in loaded.courses) _presentation(course),
    ];

    final visible = <int>[];
    for (var index = 0; index < presentations.length; index++) {
      final status = presentations[index].status;
      final matches = _filter == _CourseFilter.all ||
          (_filter == _CourseFilter.open && status == _CourseStatus.open) ||
          (_filter == _CourseFilter.result && status == _CourseStatus.result);
      if (matches) visible.add(index);
    }

    final scheme = theme.colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (loaded.fromCache) const OfflineBanner(),
        Expanded(
          child: RefreshIndicator(
            onRefresh: () async {
              context.read<CourseListBloc>().add(const CourseListRefresh());
            },
            child: NotificationListener<ScrollNotification>(
              onNotification: (notification) {
                if (notification is ScrollEndNotification &&
                    notification.metrics.extentAfter < 120 &&
                    loaded.hasMore) {
                  context.read<CourseListBloc>().add(
                        const CourseListNextPage(),
                      );
                }
                return false;
              },
              child: ListView(
                padding: const EdgeInsets.only(
                  top: 32,
                  left: 20,
                  right: 20,
                  bottom: 112,
                ),
                children: [
                  Text(
                    'Mes cours',
                    style:
                        AppTheme.titleStyle.copyWith(color: scheme.onSurface),
                  ),
                  const SizedBox(height: 20),
                  TextField(
                    controller: _searchController,
                    onChanged: _onSearchChanged,
                    decoration: InputDecoration(
                      hintText: 'Rechercher un cours...',
                      prefixIcon: const Icon(Icons.search),
                      filled: true,
                      fillColor: scheme.surface,
                      border: OutlineInputBorder(
                        borderRadius:
                            BorderRadius.circular(AppTheme.radiusField),
                        borderSide: BorderSide(color: scheme.outline),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius:
                            BorderRadius.circular(AppTheme.radiusField),
                        borderSide: BorderSide(color: scheme.outline),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius:
                            BorderRadius.circular(AppTheme.radiusField),
                        borderSide: BorderSide(color: scheme.primary),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _FilterChip(
                        label: 'Tous',
                        count: presentations.length,
                        selected: _filter == _CourseFilter.all,
                        onTap: () => _setFilter(_CourseFilter.all),
                      ),
                      _FilterChip(
                        label: 'Ouvert',
                        count: presentations
                            .where(
                              (item) => item.status == _CourseStatus.open,
                            )
                            .length,
                        selected: _filter == _CourseFilter.open,
                        dot: true,
                        onTap: () => _setFilter(_CourseFilter.open),
                      ),
                      _FilterChip(
                        label: 'Résultat',
                        count: presentations
                            .where(
                              (item) => item.status == _CourseStatus.result,
                            )
                            .length,
                        selected: _filter == _CourseFilter.result,
                        onTap: () => _setFilter(_CourseFilter.result),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  if (visible.isEmpty)
                    const Card(
                      child: Padding(
                        padding: EdgeInsets.symmetric(vertical: 32),
                        child: EmptyView(
                          icon: Icons.school_outlined,
                          title: 'Aucun cours',
                          subtitle:
                              'Aucun cours ne correspond à ce filtre. Rejoignez '
                              'un cours avec le code donné par votre professeur.',
                        ),
                      ),
                    )
                  else
                    for (final index in visible)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _CourseCard(
                          course: loaded.courses[index],
                          presentation: presentations[index],
                          onTap: () => context
                              .push('/courses/${loaded.courses[index].id}'),
                        ),
                      ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Détermine l'état affiché d'un cours.
///
/// L'API des résultats n'existe pas encore : l'état « Résultat » est déduit
/// d'une moyenne ou du mot « résultat » présente dans la description du cours.
/// Le cours archivé passe en « Au repos ».
_CoursePresentation _presentation(Course course) {
  final description = course.description ?? '';
  final lower = description.toLowerCase();
  final average = RegExp(
    r'moyenne\s*:\s*[\d.,]+\s*/\s*\d+',
    caseSensitive: false,
  ).firstMatch(description);

  if (course.isArchived) {
    return const _CoursePresentation(
      status: _CourseStatus.resting,
      subtitle: 'Aucune évaluation ouverte',
      actionLabel: 'Consulter',
      icon: Icons.storage_outlined,
    );
  }

  if (average != null ||
      lower.contains('résultat') ||
      lower.contains('resultat')) {
    return _CoursePresentation(
      status: _CourseStatus.result,
      subtitle: average?.group(0) ?? 'Votre résultat est disponible',
      actionLabel: 'Détail des notes',
      icon: _iconForCourse(course),
    );
  }

  final openCount = RegExp(
    r'(\d+)\s+évaluations?\s+ouvertes?',
    caseSensitive: false,
  ).firstMatch(description);
  return _CoursePresentation(
    status: _CourseStatus.open,
    subtitle: openCount != null
        ? '${openCount.group(1)} évaluations ouvertes'
        : 'Évaluations en cours',
    actionLabel: 'Ouvrir',
    icon: _iconForCourse(course),
  );
}

/// Icône cohérente avec la matière (Développement mobile, Bases de données…).
IconData _iconForCourse(Course course) {
  final title = course.title.toLowerCase();
  if (title.contains('donn') ||
      title.contains('base') ||
      title.contains('data')) {
    return Icons.storage_outlined;
  }
  if (title.contains('algo') || title.contains('program')) {
    return Icons.terminal;
  }
  if (title.contains('mobile') ||
      title.contains('web') ||
      title.contains('dev')) {
    return Icons.laptop_mac_outlined;
  }
  return Icons.menu_book_outlined;
}

/// Puce de filtre : fond noir quand sélectionné, sinon surface bordée.
class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.count,
    required this.selected,
    required this.onTap,
    this.dot = false,
  });

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;
  final bool dot;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    // Le fond sélectionné suit le thème : noir en clair, clair en sombre.
    // Evite un texte sombre sur fond sombre en dark mode.
    final background = selected ? scheme.onSurface : scheme.surface;
    final foreground = selected ? scheme.surface : scheme.onSurface;

    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          decoration: BoxDecoration(
            color: background,
            borderRadius: BorderRadius.circular(AppTheme.radiusButton),
            border: selected ? null : Border.all(color: scheme.outline),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (dot) ...[
                Container(
                  width: 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: scheme.primary,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 7),
              ],
              Text(
                label,
                style: AppTheme.subtitleStyle.copyWith(
                  color: foreground,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1),
                decoration: BoxDecoration(
                  color: selected
                      ? AppColors.darkSurfaceVariant
                      : scheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                ),
                child: Text(
                  '$count',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: selected ? scheme.surface : scheme.onSurfaceVariant,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Carte d'un cours : badge d'état, icône, titre, sous-titre et lien d'action.
class _CourseCard extends StatelessWidget {
  const _CourseCard({
    required this.course,
    required this.presentation,
    required this.onTap,
  });

  final Course course;
  final _CoursePresentation presentation;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final open = presentation.status == _CourseStatus.open;
    final result = presentation.status == _CourseStatus.result;
    final badgeBackground = open || result
        ? scheme.primaryContainer
        : scheme.surfaceContainerHighest;
    final badgeForeground =
        open || result ? scheme.onPrimaryContainer : scheme.onSurfaceVariant;
    final label = switch (presentation.status) {
      _CourseStatus.open => 'Ouvert',
      _CourseStatus.resting => 'Au repos',
      _CourseStatus.result => 'Résultat',
    };

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: badgeBackground,
                  borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (result)
                      Icon(
                        Icons.verified,
                        size: 13,
                        color: badgeForeground,
                      )
                    else
                      Container(
                        width: 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color:
                              open ? scheme.primary : scheme.onSurfaceVariant,
                          shape: BoxShape.circle,
                        ),
                      ),
                    const SizedBox(width: 6),
                    Text(
                      label,
                      style: AppTheme.subtitleStyle.copyWith(
                        color: badgeForeground,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Container(
                    width: 54,
                    height: 54,
                    decoration: BoxDecoration(
                      color: open
                          ? scheme.primaryContainer
                          : scheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Icon(
                      presentation.icon,
                      size: 26,
                      color: open
                          ? scheme.onPrimaryContainer
                          : scheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          course.title,
                          style: AppTheme.titleStyle.copyWith(
                            color: scheme.onSurface,
                            fontSize: 17,
                            letterSpacing: -0.3,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          presentation.subtitle,
                          style: AppTheme.subtitleStyle.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Align(
                alignment: Alignment.centerRight,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      presentation.actionLabel,
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onSurface,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Icon(Icons.chevron_right,
                        size: 18, color: scheme.onSurface),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
