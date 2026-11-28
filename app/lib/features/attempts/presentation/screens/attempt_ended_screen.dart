import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// ST-10 — Écran « Tentative terminée » avec explication de la cause.
class AttemptEndedScreen extends StatelessWidget {
  const AttemptEndedScreen({super.key, this.reason});

  final String? reason;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Tentative terminée')),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.lock_outline,
                  size: 64, color: theme.colorScheme.error),
              const SizedBox(height: 16),
              Text(
                'Votre tentative est terminée',
                style: theme.textTheme.headlineSmall,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 12),
              Text(
                reason ??
                    'La tentative a été interrompue (sortie répétée ou fin du '
                        'temps imparti). Vos réponses enregistrées ont été '
                        'conservées.',
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              FilledButton(
                onPressed: () => context.go('/courses'),
                child: const Text('Retour aux cours'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
