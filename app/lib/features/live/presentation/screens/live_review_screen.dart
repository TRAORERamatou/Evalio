import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../domain/entities/live_session.dart';
import 'live_widgets.dart';

/// ST-19 — Après la clôture d'une question : bonne réponse, distribution
/// des choix et rang de l'étudiant.
class LiveReviewScreen extends StatelessWidget {
  const LiveReviewScreen({
    super.key,
    required this.sessionId,
    this.review,
    this.onContinue,
    this.onBack,
  });

  final String sessionId;

  /// Données de correction ; la démo ST-19 est utilisée à défaut.
  final LiveReviewData? review;

  /// Ouvre le classement final (ST-20).
  final VoidCallback? onContinue;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final data = review ?? LiveReviewData.demo();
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
                title: 'Question terminée',
                subtitle: 'Quiz en direct · $sessionId',
                onBack: onBack,
                trailing: const LiveStatusPill(label: 'CLÔTURÉE'),
              ),
              const SizedBox(height: 24),
              _ResultBanner(data: data),
              const SizedBox(height: 16),
              _DistributionCard(data: data),
              const SizedBox(height: 16),
              _RankCard(data: data),
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: onContinue,
                icon: const Icon(Icons.leaderboard, size: 18),
                label: const Text('Voir le classement'),
              ),
              const SizedBox(height: 8),
              Text(
                'Le classement final sera publié à la fin de la session.',
                textAlign: TextAlign.center,
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ResultBanner extends StatelessWidget {
  const _ResultBanner({required this.data});

  final LiveReviewData data;

  @override
  Widget build(BuildContext context) {
    final background =
        data.isCorrect ? AppColors.primaryContainer : AppColors.errorContainer;
    final foreground =
        data.isCorrect ? AppColors.onPrimaryContainer : AppColors.error;
    final correctLetter = data.question.letterAt(data.correctIndex);
    final correctLabel = data.correctIndex < data.question.options.length
        ? data.question.options[data.correctIndex]
        : '';

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: background,
            child: Icon(
              data.isCorrect ? Icons.check_circle : Icons.cancel_outlined,
              color: foreground,
              size: 28,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  data.isCorrect
                      ? 'Bonne réponse ! +${data.pointsEarned} points'
                      : 'Mauvaise réponse',
                  style: AppTheme.titleStyle.copyWith(
                    fontSize: 18,
                    color: foreground,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'La bonne réponse était $correctLetter — $correctLabel',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: foreground,
                    fontSize: 13,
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

class _DistributionCard extends StatelessWidget {
  const _DistributionCard({required this.data});

  final LiveReviewData data;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final distribution = data.distribution;
    final maxPercent = distribution.fold<double>(
      0,
      (previous, value) => value > previous ? value : previous,
    );
    final scale = maxPercent <= 0 ? 1.0 : maxPercent;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.bar_chart, size: 18, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
                Text(
                  'Distribution des réponses',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurface,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              '${data.question.totalPlayers} réponses reçues',
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurfaceVariant,
                fontSize: 12,
              ),
            ),
            const SizedBox(height: 20),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (var i = 0; i < distribution.length; i++) ...[
                  if (i > 0) const SizedBox(width: 8),
                  Expanded(
                    child: _DistributionBar(
                      letter: data.question.letterAt(i),
                      percent: distribution[i],
                      height: (88 * distribution[i] / scale)
                          .clamp(10.0, 88.0)
                          .toDouble(),
                      correct: i == data.correctIndex,
                    ),
                  ),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _DistributionBar extends StatelessWidget {
  const _DistributionBar({
    required this.letter,
    required this.percent,
    required this.height,
    required this.correct,
  });

  final String letter;
  final double percent;
  final double height;
  final bool correct;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      children: [
        Text(
          '${percent.toStringAsFixed(0)} %',
          style: AppTheme.subtitleStyle.copyWith(
            color: correct ? scheme.onSurface : scheme.onSurfaceVariant,
            fontSize: 12,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 8),
        Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            height: height,
            decoration: BoxDecoration(
              color:
                  correct ? AppColors.primary : scheme.surfaceContainerHighest,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(AppTheme.radiusField),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(
            color: correct
                ? AppColors.primaryContainer
                : scheme.surfaceContainerHighest,
            shape: BoxShape.circle,
          ),
          alignment: Alignment.center,
          child: Text(
            letter,
            style: AppTheme.buttonStyle.copyWith(
              fontSize: 12,
              color: correct
                  ? AppColors.onPrimaryContainer
                  : scheme.onSurfaceVariant,
            ),
          ),
        ),
      ],
    );
  }
}

/// Rang de l'étudiant et score cumulé (wireframe ST-19).
class _RankCard extends StatelessWidget {
  const _RankCard({required this.data});

  final LiveReviewData data;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final rank = data.rank == 1 ? '1er' : '${data.rank}e';

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Row(
        children: [
          const CircleAvatar(
            backgroundColor: AppColors.primary,
            child: Icon(
              Icons.emoji_events_outlined,
              color: AppColors.onPrimary,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Votre rang',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                    fontSize: 12,
                  ),
                ),
                Text(
                  '$rank sur ${data.totalPlayers}',
                  style: AppTheme.titleStyle.copyWith(
                    fontSize: 18,
                    color: scheme.onSurface,
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: AppColors.primary,
              borderRadius: BorderRadius.circular(AppTheme.radiusButton),
            ),
            child: Text(
              '${formatLiveScore(data.totalScore)} pts',
              style: AppTheme.buttonStyle.copyWith(
                fontSize: 14,
                color: AppColors.onPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
