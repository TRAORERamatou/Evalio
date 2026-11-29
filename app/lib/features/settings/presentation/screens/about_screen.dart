import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/top_bar_actions.dart';

/// Écran À propos : version, édition et établissement.
class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  static const String version = '0.1.0';
  static const String edition = 'Evalio Académique';
  static const String school = 'BIT Koudougou';

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: const Text('À propos'),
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
                  padding: const EdgeInsets.symmetric(
                    horizontal: 20,
                    vertical: 28,
                  ),
                  child: Column(
                    children: [
                      Image.asset(
                        'assets/images/evalio-logo.png',
                        height: 56,
                        errorBuilder: (_, __, ___) => Icon(
                          Icons.school_outlined,
                          size: 48,
                          color: theme.colorScheme.primary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        edition,
                        style: AppTheme.titleStyle,
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Application d\'évaluation académique pour les '
                        'étudiants du BIT Koudougou.',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 20),
                      const _AboutRow(label: 'Version', value: version),
                      const _AboutRow(label: 'Édition', value: edition),
                      const _AboutRow(label: 'Établissement', value: school),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Les enseignants utilisent la version web Evalio. '
                'Cette application mobile est réservée aux étudiants.',
                style: AppTheme.subtitleStyle.copyWith(
                  fontSize: 12,
                  color: theme.colorScheme.onSurfaceVariant,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AboutRow extends StatelessWidget {
  const _AboutRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusField),
      ),
      child: Row(
        children: [
          Text(
            label,
            style: AppTheme.fieldLabelStyle.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const Spacer(),
          Text(value, style: AppTheme.subtitleStyle),
        ],
      ),
    );
  }
}
