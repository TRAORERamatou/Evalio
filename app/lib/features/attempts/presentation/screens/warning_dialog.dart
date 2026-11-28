import 'package:flutter/material.dart';

/// ST-09 — Dialogue d'avertissement après une sortie de la tentative.
class WarningDialog extends StatelessWidget {
  const WarningDialog({
    super.key,
    required this.warningCount,
    required this.maxWarnings,
    this.onReturn,
  });

  final int warningCount;
  final int maxWarnings;
  final VoidCallback? onReturn;

  static Future<void> show(
    BuildContext context, {
    required int warningCount,
    required int maxWarnings,
  }) {
    return showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (context) => WarningDialog(
        warningCount: warningCount,
        maxWarnings: maxWarnings,
        onReturn: () => Navigator.of(context).pop(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final remaining = maxWarnings - warningCount;
    return AlertDialog(
      icon: Icon(Icons.warning_amber_rounded,
          size: 48, color: theme.colorScheme.error),
      title: const Text('Vous avez quitté le test'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text('Avertissement $warningCount sur $maxWarnings'),
          const SizedBox(height: 8),
          Text(
            remaining <= 1
                ? 'La prochaine sortie mettra fin au test.'
                : 'Encore $remaining sorties autorisées.',
          ),
        ],
      ),
      actions: [
        FilledButton(
          onPressed: onReturn,
          child: const Text('Retour au test'),
        ),
      ],
    );
  }
}
