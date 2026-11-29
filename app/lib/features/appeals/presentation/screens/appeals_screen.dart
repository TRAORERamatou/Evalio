import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/empty_view.dart';
import '../../../../core/widgets/error_view.dart';
import '../../../../core/widgets/loading_view.dart';

/// État local de la liste des réclamations.
enum _AppealsStatus { loading, empty, error }

/// Écran ST-16 : « Mes réclamations ».
///
/// L'API `/appeals` n'existe pas encore : la liste est vide par défaut.
/// Un [loader] peut être injecté pour tester les états chargement / erreur
/// quand l'endpoint sera branché.
class AppealsScreen extends StatefulWidget {
  const AppealsScreen({super.key, this.loader});

  /// Chargement des réclamations (retourne une liste vide par défaut).
  final Future<void> Function()? loader;

  @override
  State<AppealsScreen> createState() => _AppealsScreenState();
}

class _AppealsScreenState extends State<AppealsScreen> {
  _AppealsStatus _status = _AppealsStatus.loading;
  int _tab = 0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _status = _AppealsStatus.loading);
    try {
      final loader = widget.loader;
      if (loader != null) await loader();
      if (!mounted) return;
      setState(() => _status = _AppealsStatus.empty);
    } catch (_) {
      if (!mounted) return;
      setState(() => _status = _AppealsStatus.error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        toolbarHeight: 72,
        title: Image.asset('assets/images/evalio-logo.png', height: 32),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: CircleAvatar(
              backgroundColor: scheme.surfaceContainerHighest,
              child: Text(
                'AS',
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(
          top: 24,
          left: 20,
          right: 20,
          bottom: 32,
        ),
        children: [
          Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  color: scheme.primary,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 8),
              Text(
                'ESPACE ÉTUDIANT',
                style: AppTheme.fieldLabelStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontSize: 11,
                  letterSpacing: 1.2,
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Text(
                  'Réclamations',
                  style: AppTheme.titleStyle.copyWith(color: scheme.onSurface),
                ),
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Text(
                  '0 requête active',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            'Suivi transparent des contestations pédagogiques et arbitrage '
            'des notes.',
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              _AppealFilterChip(
                label: 'En cours',
                count: 0,
                selected: _tab == 0,
                onTap: () => setState(() => _tab = 0),
              ),
              const SizedBox(width: 8),
              _AppealFilterChip(
                label: 'Traitées',
                count: 0,
                selected: _tab == 1,
                onTap: () => setState(() => _tab = 1),
              ),
            ],
          ),
          const SizedBox(height: 20),
          _buildStatusBody(theme),
        ],
      ),
    );
  }

  Widget _buildStatusBody(ThemeData theme) {
    if (_status == _AppealsStatus.loading) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 48),
        child: LoadingView(message: 'Chargement des réclamations'),
      );
    }

    if (_status == _AppealsStatus.error) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 32),
        child: ErrorView(
          message: 'Impossible de charger vos réclamations.',
          onRetry: _load,
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 24),
            child: EmptyView(
              icon: Icons.report_outlined,
              title: 'Aucune réclamation',
              subtitle: 'Vos contestations apparaîtront ici dès que vous en '
                  'enverrez une.',
              actionLabel: 'Nouvelle réclamation',
              onAction: () => context.push('/appeals/new'),
            ),
          ),
        ),
        const SizedBox(height: 20),
        Card(
          color: theme.colorScheme.surfaceContainerHighest,
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                CircleAvatar(
                  backgroundColor: theme.colorScheme.primaryContainer,
                  child: Icon(
                    Icons.lightbulb_outlined,
                    color: theme.colorScheme.onPrimaryContainer,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Délai moyen d\'arbitrage',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: theme.colorScheme.onSurface,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Les corps enseignants répondent en moyenne sous 48 '
                        'heures ouvrées.',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// Puce de filtre « En cours / Traitées » du frame ST-16.
class _AppealFilterChip extends StatelessWidget {
  const _AppealFilterChip({
    required this.label,
    required this.count,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          decoration: BoxDecoration(
            color: selected ? scheme.onSurface : scheme.surface,
            borderRadius: BorderRadius.circular(AppTheme.radiusButton),
            border: selected ? null : Border.all(color: scheme.outline),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                label,
                style: AppTheme.subtitleStyle.copyWith(
                  color: selected ? scheme.surface : scheme.onSurface,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1),
                decoration: BoxDecoration(
                  color: selected
                      ? scheme.primary
                      : scheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                ),
                child: Text(
                  '$count',
                  style: AppTheme.subtitleStyle.copyWith(
                    color:
                        selected ? scheme.onPrimary : scheme.onSurfaceVariant,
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
