import 'package:flutter/material.dart';

/// Badge « en attente » pour les sauvegardes optimistes (réponse écrite).
class PendingBadge extends StatelessWidget {
  final bool pending;

  const PendingBadge({super.key, required this.pending});

  @override
  Widget build(BuildContext context) {
    if (!pending) return const SizedBox.shrink();
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: theme.colorScheme.tertiaryContainer,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: 10,
            height: 10,
            child: CircularProgressIndicator(
              strokeWidth: 1.5,
              color: theme.colorScheme.onTertiaryContainer,
            ),
          ),
          const SizedBox(width: 6),
          Text(
            'Enregistrement…',
            style: theme.textTheme.labelSmall?.copyWith(
              color: theme.colorScheme.onTertiaryContainer,
            ),
          ),
        ],
      ),
    );
  }
}
