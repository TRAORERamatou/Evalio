import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import '../../domain/entities/history_event.dart';

/// Historique d'accès et de révisions de l'étudiant.
///
/// Les événements de démonstration sont remplacés par [events] quand une liste
/// est injectée (tests ou future source de données serveur).
class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key, this.events, this.initialFilter});

  /// Événements à afficher ; [HistoryEvent.demo] par défaut.
  final List<HistoryEvent>? events;

  /// Filtre actif au premier affichage ; [HistoryCategory.all] par défaut.
  final HistoryCategory? initialFilter;

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  late HistoryCategory _filter;

  @override
  void initState() {
    super.initState();
    _filter = widget.initialFilter ?? HistoryCategory.all;
  }

  List<HistoryEvent> get _events => widget.events ?? HistoryEvent.demo;

  List<HistoryEvent> get _visible => _filter == HistoryCategory.all
      ? _events
      : _events.where((event) => event.category == _filter).toList();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final visible = _visible;
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: const Text('Historique'),
        actions: const [TopBarActions()],
      ),
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              child: Text(
                'Accès et révisions',
                style: AppTheme.titleStyle.copyWith(fontSize: 18),
              ),
            ),
            SizedBox(
              height: 48,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: HistoryCategory.values.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, index) {
                  final category = HistoryCategory.values[index];
                  return ChoiceChip(
                    label: Text(category.label),
                    selected: _filter == category,
                    onSelected: (_) => setState(() => _filter = category),
                  );
                },
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: visible.isEmpty
                  ? const EmptyView(
                      icon: Icons.history_toggle_off,
                      title: 'Aucun événement',
                      subtitle: 'Aucune activité ne correspond à ce filtre.',
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                      itemCount: visible.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 10),
                      itemBuilder: (context, index) {
                        final event = visible[index];
                        return _EventTile(event: event);
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EventTile extends StatelessWidget {
  const _EventTile({required this.event});

  final HistoryEvent event;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CircleAvatar(
              backgroundColor: theme.colorScheme.surfaceContainerHighest,
              child:
                  Icon(event.category.icon, color: theme.colorScheme.primary),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    event.title,
                    style: AppTheme.subtitleStyle.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    event.detail,
                    style: AppTheme.subtitleStyle.copyWith(
                      fontSize: 12,
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    event.dateLabel,
                    style: AppTheme.fieldLabelStyle.copyWith(
                      fontSize: 10,
                      color: theme.colorScheme.onSurfaceVariant,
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
