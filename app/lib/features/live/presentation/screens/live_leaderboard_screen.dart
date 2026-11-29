import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../domain/entities/live_session.dart';
import 'live_widgets.dart';

/// ST-20 — Classement final d'une session live (noms et scores uniquement).
class LiveLeaderboardScreen extends StatelessWidget {
  const LiveLeaderboardScreen({
    super.key,
    required this.sessionId,
    this.leaderboard,
    this.onBackToCourse,
    this.onBack,
  });

  final String sessionId;

  /// Classement affiché ; la démo ST-20 est utilisée à défaut.
  final LiveLeaderboardData? leaderboard;
  final VoidCallback? onBackToCourse;
  final VoidCallback? onBack;

  void _backToCourse(BuildContext context) {
    final handler = onBackToCourse;
    if (handler != null) {
      handler();
      return;
    }
    context.go('/courses');
  }

  @override
  Widget build(BuildContext context) {
    final data = leaderboard ?? LiveLeaderboardData.demo();
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: const LiveAppBar(),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.only(
            top: 20,
            left: 20,
            right: 20,
            bottom: 32,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              LiveHeader(
                title: 'Classement final',
                subtitle: 'Quiz en direct · $sessionId',
                onBack: onBack,
                trailing: const LiveStatusPill(label: 'TERMINÉ'),
              ),
              const SizedBox(height: 24),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      for (var i = 0; i < data.entries.length; i++) ...[
                        if (i > 0)
                          Divider(
                              height: 1,
                              color: scheme.outline.withValues(
                                alpha: 0.5,
                              )),
                        _LeaderboardRow(entry: data.entries[i]),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Icon(Icons.lock_outline,
                      size: 16, color: scheme.onSurfaceVariant),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Noms et scores uniquement.',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onSurfaceVariant,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: () => _backToCourse(context),
                icon: const Icon(Icons.arrow_back, size: 18),
                label: const Text('Retour au cours'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LeaderboardRow extends StatelessWidget {
  const _LeaderboardRow({required this.entry});

  final LiveLeaderboardEntry entry;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final medalColors = <Color>[
      AppColors.primary,
      scheme.onSurfaceVariant,
      AppColors.warning,
    ];
    final badgeColor = entry.rank <= 3
        ? medalColors[entry.rank - 1]
        : scheme.surfaceContainerHighest;

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
      decoration: BoxDecoration(
        color: entry.isYou ? AppColors.primaryContainer : Colors.transparent,
        borderRadius: BorderRadius.circular(AppTheme.radiusField),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: badgeColor,
            child: Text(
              '${entry.rank}',
              style: AppTheme.buttonStyle.copyWith(
                fontSize: 13,
                color: entry.rank <= 3
                    ? AppColors.onPrimary
                    : scheme.onSurfaceVariant,
              ),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Row(
              children: [
                Flexible(
                  child: Text(
                    entry.name,
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (entry.isYou && entry.name != 'Vous') ...[
                  const SizedBox(width: 8),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: AppColors.primary,
                      borderRadius:
                          BorderRadius.circular(AppTheme.radiusButton),
                    ),
                    child: Text(
                      'Vous',
                      style: AppTheme.fieldLabelStyle.copyWith(
                        fontSize: 10,
                        color: AppColors.onPrimary,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          Text(
            '${formatLiveScore(entry.score)} pts',
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurface,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
