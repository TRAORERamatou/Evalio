import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/top_bar_actions.dart';
import 'settings_routes.dart';

/// Demande de suppression du compte (étudiants).
///
/// Aucun endpoint n'existe encore : la double validation affiche un message
/// explicite « à venir » et ne touche ni au compte ni aux données locales.
class DeleteAccountScreen extends StatefulWidget {
  const DeleteAccountScreen({super.key});

  static const String route = SettingsRoutes.deleteAccount;
  static const String confirmationWord = 'SUPPRIMER';
  static const String comingSoonMessage =
      'Fonctionnalité à venir : la suppression du compte n\'est pas encore '
      'disponible.';

  @override
  State<DeleteAccountScreen> createState() => _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends State<DeleteAccountScreen> {
  bool _requested = false;

  Future<void> _start() async {
    final accepted = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        icon: const Icon(Icons.warning_amber_outlined),
        title: const Text('Supprimer mon compte ?'),
        content: const Text(
          'Action irréversible : vos cours, devoirs et notes seraient '
          'définitivement perdus. Cette demande nécessite une seconde '
          'validation.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: Theme.of(context).colorScheme.error,
              minimumSize: const Size(88, 40),
            ),
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Continuer'),
          ),
        ],
      ),
    );
    if (accepted != true || !mounted) return;
    await _finalConfirmation();
  }

  Future<void> _finalConfirmation() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (_) => const _FinalConfirmationDialog(),
    );
    if (confirmed != true || !mounted) return;
    setState(() => _requested = true);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text(DeleteAccountScreen.comingSoonMessage)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: const Text('Supprimer mon compte'),
        actions: const [TopBarActions()],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      CircleAvatar(
                        radius: 28,
                        backgroundColor: theme.colorScheme.errorContainer,
                        child: Icon(
                          Icons.delete_forever_outlined,
                          color: theme.colorScheme.error,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'Action irréversible',
                        style: AppTheme.titleStyle.copyWith(fontSize: 18),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'La suppression du compte effacerait votre profil, '
                        'votre historique et vos résultats. Vous devrez '
                        'confirmer deux fois avant toute suppression.',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: 20),
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: theme.colorScheme.error,
                          foregroundColor: theme.colorScheme.onError,
                        ),
                        onPressed: _start,
                        icon: const Icon(Icons.delete_outline),
                        label: const Text('Supprimer mon compte'),
                      ),
                      if (_requested) ...[
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(
                              AppTheme.radiusField,
                            ),
                          ),
                          child: const Text(
                            DeleteAccountScreen.comingSoonMessage,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Aucun service de suppression n\'est connecté pour le moment : '
                'aucune donnée n\'est modifiée par cette demande.',
                style: AppTheme.subtitleStyle.copyWith(
                  fontSize: 12,
                  color: theme.colorScheme.onSurfaceVariant,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}

/// Second niveau de validation : saisie exacte du mot [confirmationWord].
class _FinalConfirmationDialog extends StatefulWidget {
  const _FinalConfirmationDialog();

  @override
  State<_FinalConfirmationDialog> createState() =>
      _FinalConfirmationDialogState();
}

class _FinalConfirmationDialogState extends State<_FinalConfirmationDialog> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final matches =
        _controller.text.trim() == DeleteAccountScreen.confirmationWord;
    return AlertDialog(
      title: const Text('Confirmation finale'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Saisissez ${DeleteAccountScreen.confirmationWord} pour '
              'confirmer votre demande.',
              style: AppTheme.subtitleStyle,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _controller,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                hintText: DeleteAccountScreen.confirmationWord,
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text('Annuler'),
        ),
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: theme.colorScheme.error,
            minimumSize: const Size(88, 40),
          ),
          onPressed: matches ? () => Navigator.of(context).pop(true) : null,
          child: const Text('Confirmer la suppression'),
        ),
      ],
    );
  }
}
