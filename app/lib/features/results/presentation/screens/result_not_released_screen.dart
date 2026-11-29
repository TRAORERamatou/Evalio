import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import 'result_screen.dart';

/// ST-13 — « Résultat pas encore disponible » : la copie est en cours de
/// correction et la note sera publiée par l'enseignant.
///
/// L'endpoint `GET /attempts/:id/result` n'existe pas encore : les détails
/// (évaluateur, date de remise, délai estimé) sont injectables via le
/// constructeur et affichés avec leurs valeurs de démonstration par défaut.
class ResultNotReleasedScreen extends StatelessWidget {
  const ResultNotReleasedScreen({
    super.key,
    required this.attemptId,
    this.quizTitle = 'Devoir 1',
    this.courseTitle = 'Développement mobile',
    this.evaluator = 'M. Salif Ouedraogo',
    this.evaluatorInitials = 'SO',
    this.submittedAt = '10 déc. à 09:28',
    this.writtenQuestions = '1 question en relecture',
    this.deliberation = 'Sous 48 heures',
    this.onRefresh,
    this.onBack,
  });

  final String attemptId;
  final String quizTitle;
  final String courseTitle;
  final String evaluator;
  final String evaluatorInitials;
  final String submittedAt;
  final String writtenQuestions;
  final String deliberation;
  final VoidCallback? onRefresh;
  final VoidCallback? onBack;

  void _refresh(BuildContext context) {
    final handler = onRefresh;
    if (handler != null) {
      handler();
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Statut inchangé : la correction est toujours en cours.'),
      ),
    );
  }

  void _back(BuildContext context) {
    final handler = onBack;
    if (handler != null) {
      handler();
      return;
    }
    context.go('/courses');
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
        title: const BrandLogo(height: 32),
        actions: const [TopBarActions()],
      ),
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
              Row(
                children: [
                  ScreenBackButton(onTap: () => _back(context)),
                  const Spacer(),
                  StatusPill(
                    label: 'En cours de correction',
                    background: scheme.primaryContainer,
                    foreground: scheme.onPrimaryContainer,
                    dot: true,
                    dotColor: scheme.primary,
                  ),
                ],
              ),
              const SizedBox(height: 48),
              Icon(Icons.hourglass_empty, size: 56, color: scheme.onSurface),
              const SizedBox(height: 24),
              Text(
                'Résultat pas encore disponible',
                textAlign: TextAlign.center,
                style: AppTheme.titleStyle.copyWith(
                  color: scheme.onSurface,
                  fontSize: 20,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Votre enseignant corrige encore. Il apparaîtra ici dès sa '
                'publication.',
                textAlign: TextAlign.center,
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 28),
              _DetailsCard(
                initials: evaluatorInitials,
                quizTitle: quizTitle,
                courseTitle: courseTitle,
                evaluator: evaluator,
                submittedAt: submittedAt,
                writtenQuestions: writtenQuestions,
                deliberation: deliberation,
              ),
              const SizedBox(height: 16),
              _NotificationCard(),
              const SizedBox(height: 20),
              OutlinedButton.icon(
                onPressed: () => _refresh(context),
                icon: const Icon(Icons.refresh, size: 18),
                label: const Text('Actualiser le statut'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => _back(context),
                style: OutlinedButton.styleFrom(
                  backgroundColor: scheme.surface,
                ),
                child: const Text('Retour au cours'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Carte récapitulative de la copie en attente de délibération.
class _DetailsCard extends StatelessWidget {
  const _DetailsCard({
    required this.initials,
    required this.quizTitle,
    required this.courseTitle,
    required this.evaluator,
    required this.submittedAt,
    required this.writtenQuestions,
    required this.deliberation,
  });

  final String initials;
  final String quizTitle;
  final String courseTitle;
  final String evaluator;
  final String submittedAt;
  final String writtenQuestions;
  final String deliberation;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      color: scheme.surfaceContainerHighest.withValues(alpha: 0.55),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CircleAvatar(
                  backgroundColor: scheme.surface,
                  child: Text(
                    initials,
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '$quizTitle · $courseTitle',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        'Évaluateur : $evaluator',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            _DetailRow(
              icon: Icons.calendar_month_outlined,
              label: 'Copie remise le',
              value: submittedAt,
            ),
            const SizedBox(height: 18),
            _DetailRow(
              icon: Icons.edit_note_outlined,
              label: 'Questions à réponse rédigée',
              value: writtenQuestions,
            ),
            const SizedBox(height: 18),
            _DetailRow(
              icon: Icons.schedule,
              label: 'Délibération estimée',
              value: deliberation,
            ),
          ],
        ),
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Icon(icon, size: 20, color: scheme.onSurfaceVariant),
        const SizedBox(width: 14),
        Expanded(
          child: Text(
            label,
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurface,
            ),
          ),
        ),
        const SizedBox(width: 12),
        SizedBox(
          width: 130,
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurface,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ],
    );
  }
}

/// Encadré « Notification automatique activée » de la frame ST-13.
class _NotificationCard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      color: scheme.surfaceContainerHighest.withValues(alpha: 0.55),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.notifications_active_outlined,
                color: scheme.onSurfaceVariant),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Notification automatique activée',
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Une alerte vous sera envoyée dès l’affichage de votre note.',
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurfaceVariant,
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
