import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Actions communes à toutes les barres supérieures : notifications et profil.
///
/// Présentes sur chaque écran principal pour rester accessibles en permanence.
class TopBarActions extends StatelessWidget {
  const TopBarActions({super.key, this.showEdit = false});

  /// Affiche l'icône d'édition (utile uniquement sur SH-05).
  final bool showEdit;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (showEdit)
          IconButton(
            icon: const Icon(Icons.edit_outlined),
            tooltip: 'Modifier le profil',
            onPressed: () => context.push('/profile/edit'),
          ),
        IconButton(
          icon: const Icon(Icons.notifications_none_outlined),
          tooltip: 'Notifications',
          onPressed: () => context.push('/notifications'),
        ),
        Padding(
          padding: const EdgeInsets.only(right: 16),
          child: InkWell(
            onTap: () => context.push('/profile'),
            borderRadius: BorderRadius.circular(999),
            child: CircleAvatar(
              backgroundColor: theme.colorScheme.primaryContainer,
              child: Icon(
                Icons.person,
                size: 20,
                color: theme.colorScheme.onPrimaryContainer,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
