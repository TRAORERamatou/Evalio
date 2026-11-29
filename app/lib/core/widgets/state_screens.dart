import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_theme.dart';
import 'loading_view.dart';
import 'offline_banner.dart';

/// Écrans d'état réutilisables STA-01 à STA-13 (`docs/14-ui-design.md`).
///
/// Chaque état est un widget `const` autonome : titre, message, icône et
/// action optionnelle. Ils sont pensés pour être insérés dans le `body`
/// d'un Scaffold existant (le router et le shell ne sont pas modifiés ici).
///
/// Une fabrique [stateScreen] permet aussi de choisir l'état par enum.

/// Disposition commune : icône cerclée, titre, message et action lime.
class _StateLayout extends StatelessWidget {
  const _StateLayout({
    required this.icon,
    required this.title,
    required this.message,
    this.iconColor,
    this.actionLabel,
    this.onAction,
    this.banner,
  });

  final IconData icon;
  final String title;
  final String message;
  final Color? iconColor;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Widget? banner;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (banner != null) ...[banner!, const SizedBox(height: 24)],
            CircleAvatar(
              radius: 40,
              backgroundColor: scheme.surfaceContainerHighest,
              child: Icon(
                icon,
                size: 36,
                color: iconColor ?? scheme.primary,
              ),
            ),
            const SizedBox(height: 20),
            Text(
              title,
              style: AppTheme.titleStyle.copyWith(
                fontSize: 20,
                color: scheme.onSurface,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              message,
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 24),
              FilledButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}

/// STA-01 — Cours vide (étudiant).
class Sta01EmptyCoursesStudent extends StatelessWidget {
  const Sta01EmptyCoursesStudent({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.school_outlined,
        title: title ?? 'Rejoignez votre premier cours',
        message: message ??
            'Demandez un code de participation à votre '
                'enseignant.',
        actionLabel: actionLabel ?? 'Rejoindre un cours',
        onAction: onAction,
      );
}

/// STA-02 — Cours vide (enseignant).
class Sta02EmptyCoursesTeacher extends StatelessWidget {
  const Sta02EmptyCoursesTeacher({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.add_business_outlined,
        title: title ?? 'Créez votre premier cours',
        message: message ?? 'Vos étudiants rejoignent avec un code.',
        actionLabel: actionLabel ?? 'Créer un cours',
        onAction: onAction,
      );
}

/// STA-03 — Hors ligne avec données mises en cache (NFR-04).
class Sta03OfflineWithCache extends StatelessWidget {
  const Sta03OfflineWithCache({
    super.key,
    this.title,
    this.message,
    this.offlineMessage,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? offlineMessage;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.cloud_off_outlined,
        title: title ?? 'Vos cours enregistrés',
        message: message ?? 'Les données affichées proviennent du cache.',
        banner: OfflineBanner(
          message: offlineMessage ?? 'Hors ligne — cours en cache',
        ),
        actionLabel: actionLabel ?? 'Réessayer',
        onAction: onAction,
      );
}

/// STA-04 — Cours sans évaluation publiée.
class Sta04NoAssessment extends StatelessWidget {
  const Sta04NoAssessment({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.assignment_outlined,
        title: title ?? 'Aucune évaluation',
        message: message ??
            'Votre enseignant n’a pas encore publié '
                'd’évaluation.',
        actionLabel: actionLabel,
        onAction: onAction,
      );
}

/// STA-05 — Chargement avec squelettes (skeleton placeholders).
class Sta05Loading extends StatelessWidget {
  const Sta05Loading({super.key, this.message});

  final String? message;

  @override
  Widget build(BuildContext context) => Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              LoadingView(message: message ?? 'Chargement en cours…'),
              const SizedBox(height: 24),
              const _SkeletonBar(widthFactor: 0.9),
              const SizedBox(height: 12),
              const _SkeletonBar(widthFactor: 0.75),
              const SizedBox(height: 12),
              const _SkeletonBar(widthFactor: 0.85),
            ],
          ),
        ),
      );
}

/// STA-06 — Erreur avec réessai.
class Sta06ErrorWithRetry extends StatelessWidget {
  const Sta06ErrorWithRetry({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.error_outline,
        iconColor: Theme.of(context).colorScheme.error,
        title: title ?? 'Une erreur est survenue',
        message: message ?? 'Vérifiez votre connexion et réessayez.',
        actionLabel: actionLabel ?? 'Réessayer',
        onAction: onAction,
      );
}

/// STA-07 — Rien à corriger (enseignant).
class Sta07NothingToGrade extends StatelessWidget {
  const Sta07NothingToGrade({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.check_circle_outline,
        title: title ?? 'Rien à corriger',
        message: message ?? 'Vous pouvez passer à la délibération.',
        actionLabel: actionLabel ?? 'Aller à la délibération',
        onAction: onAction,
      );
}

/// STA-08 — Live en attente de l'hôte.
class Sta08LiveWaiting extends StatelessWidget {
  const Sta08LiveWaiting({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.hourglass_empty,
        title: title ?? 'En attente de l’hôte',
        message: message ?? 'La première question apparaîtra ici.',
        actionLabel: actionLabel,
        onAction: onAction,
      );
}

/// STA-09 — Live en reconnexion (FR-LIV-07).
class Sta09LiveReconnecting extends StatelessWidget {
  const Sta09LiveReconnecting({
    super.key,
    this.questionLabel,
    this.message,
  });

  final String? questionLabel;
  final String? message;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              questionLabel ?? 'Q3',
              style: AppTheme.titleStyle.copyWith(
                fontSize: 20,
                color: scheme.onSurface,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              decoration: BoxDecoration(
                color: AppColors.warningContainer,
                borderRadius: BorderRadius.circular(AppTheme.radiusField),
              ),
              child: Row(
                children: [
                  const Icon(Icons.wifi_off,
                      color: AppColors.warning, size: 20),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      message ?? 'Reconnexion en cours…',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: AppColors.warning,
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            const _SkeletonBar(widthFactor: 0.95),
            const SizedBox(height: 12),
            const _SkeletonBar(widthFactor: 0.8),
          ],
        ),
      ),
    );
  }
}

/// STA-10 — Aucune réclamation.
class Sta10NoAppeal extends StatelessWidget {
  const Sta10NoAppeal({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.flag_outlined,
        title: title ?? 'Aucune réclamation',
        message: message ?? 'Vous n’avez déposé aucune réclamation.',
        actionLabel: actionLabel,
        onAction: onAction,
      );
}

/// STA-11 — Réclamation close (FR-APL-03).
class Sta11AppealClosed extends StatelessWidget {
  const Sta11AppealClosed({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.cancel_outlined,
        iconColor: Theme.of(context).colorScheme.error,
        title: title ?? 'Réclamation close',
        message: message ??
            'Le délai est dépassé. Contactez votre '
                'enseignant personnellement.',
        actionLabel: actionLabel ?? 'Retour',
        onAction: onAction,
      );
}

/// STA-12 — Fenêtre d'évaluation fermée (409 WINDOW_CLOSED).
class Sta12WindowClosed extends StatelessWidget {
  const Sta12WindowClosed({
    super.key,
    this.title,
    this.message,
    this.actionLabel,
    this.onAction,
  });

  final String? title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => _StateLayout(
        icon: Icons.lock_outline,
        iconColor: Theme.of(context).colorScheme.error,
        title: title ?? 'Évaluation fermée',
        message: message ?? 'Vous ne pouvez plus démarrer de tentative.',
        actionLabel: actionLabel ?? 'Retour au cours',
        onAction: onAction,
      );
}

/// STA-13 — Confirmation de retour pendant une tentative.
///
/// Ce n'est pas un `body` : le widget est le contenu d'un [AlertDialog]
/// affiché par-dessus la tentative.
class Sta13BackDuringAttempt extends StatelessWidget {
  const Sta13BackDuringAttempt({
    super.key,
    this.title,
    this.message,
    this.stayLabel,
    this.leaveLabel,
    this.onStay,
    this.onLeave,
  });

  final String? title;
  final String? message;
  final String? stayLabel;
  final String? leaveLabel;
  final VoidCallback? onStay;
  final VoidCallback? onLeave;

  @override
  Widget build(BuildContext context) => AlertDialog(
        icon: Icon(Icons.warning_amber_outlined,
            color: Theme.of(context).colorScheme.error),
        title: Text(
          title ?? 'Quitter le devoir ?',
          style: AppTheme.titleStyle.copyWith(fontSize: 18),
        ),
        content: Text(
          message ??
              'Vos réponses sont enregistrées. Le minuteur continue. '
                  'Partir compte comme une sortie.',
          style: AppTheme.subtitleStyle,
        ),
        actions: [
          TextButton(
            onPressed: () {
              final handler = onStay;
              if (handler != null) {
                handler();
                return;
              }
              Navigator.of(context).pop(false);
            },
            child: Text(stayLabel ?? 'Rester dans le devoir'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              minimumSize: const Size(88, 40),
            ),
            onPressed: () {
              final handler = onLeave;
              if (handler != null) {
                handler();
                return;
              }
              Navigator.of(context).pop(true);
            },
            child: Text(leaveLabel ?? 'Quitter'),
          ),
        ],
      );
}

/// Ouvre le dialogue STA-13 et renvoie `true` si l'étudiant quitte.
Future<bool?> showBackDuringAttemptDialog({
  required BuildContext context,
  String? title,
  String? message,
  VoidCallback? onStay,
}) =>
    showDialog<bool>(
      context: context,
      builder: (dialogContext) => Sta13BackDuringAttempt(
        title: title,
        message: message,
        onStay: onStay ?? () => Navigator.of(dialogContext).pop(false),
      ),
    );

class _SkeletonBar extends StatelessWidget {
  const _SkeletonBar({required this.widthFactor});

  final double widthFactor;

  @override
  Widget build(BuildContext context) => FractionallySizedBox(
        widthFactor: widthFactor,
        child: Container(
          height: 16,
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surfaceContainerHighest,
            borderRadius: BorderRadius.circular(AppTheme.radiusField),
          ),
        ),
      );
}

/// Identifiants des treize états obligatoires.
enum StateScreenKind {
  emptyCoursesStudent,
  emptyCoursesTeacher,
  offlineWithCache,
  noAssessment,
  loading,
  errorWithRetry,
  nothingToGrade,
  liveWaiting,
  liveReconnecting,
  noAppeal,
  appealClosed,
  windowClosed,
  backDuringAttempt,
}

/// Fabrique pratique pour choisir un état sans importer sa classe.
///
/// Les paramètres non fournis utilisent le libellé par défaut de l'état.
Widget stateScreen(
  StateScreenKind kind, {
  Key? key,
  String? title,
  String? message,
  String? actionLabel,
  VoidCallback? onAction,
}) =>
    switch (kind) {
      StateScreenKind.emptyCoursesStudent => Sta01EmptyCoursesStudent(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.emptyCoursesTeacher => Sta02EmptyCoursesTeacher(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.offlineWithCache => Sta03OfflineWithCache(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.noAssessment => Sta04NoAssessment(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.loading => Sta05Loading(key: key, message: message),
      StateScreenKind.errorWithRetry => Sta06ErrorWithRetry(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.nothingToGrade => Sta07NothingToGrade(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.liveWaiting => Sta08LiveWaiting(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.liveReconnecting => Sta09LiveReconnecting(
          key: key,
          message: message,
        ),
      StateScreenKind.noAppeal => Sta10NoAppeal(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.appealClosed => Sta11AppealClosed(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.windowClosed => Sta12WindowClosed(
          key: key,
          title: title,
          message: message,
          actionLabel: actionLabel,
          onAction: onAction,
        ),
      StateScreenKind.backDuringAttempt => Sta13BackDuringAttempt(
          key: key,
          title: title,
          message: message,
          onLeave: onAction,
        ),
    };
