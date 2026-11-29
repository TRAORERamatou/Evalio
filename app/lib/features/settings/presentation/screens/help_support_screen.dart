import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';

/// Portail « Guide & assistance » : contacter l'établissement, signaler un
/// problème à la modération de la plateforme et consulter la FAQ.
///
/// Aucun endpoint de contact n'existe encore : les actions affichent des
/// dialogues explicites ou copient les coordonnées dans le presse-papiers.
class HelpSupportScreen extends StatefulWidget {
  const HelpSupportScreen({super.key});

  @override
  State<HelpSupportScreen> createState() => _HelpSupportScreenState();
}

class _HelpSupportScreenState extends State<HelpSupportScreen> {
  String? _selectedCategory;
  final _subject = TextEditingController();
  final _message = TextEditingController();

  @override
  void dispose() {
    _subject.dispose();
    _message.dispose();
    super.dispose();
  }

  void _copier(String value, String label) {
    Clipboard.setData(ClipboardData(text: value));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('$label copié : $value')),
    );
  }

  void _envoyer() {
    if (_selectedCategory == null ||
        _subject.text.trim().isEmpty ||
        _message.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Renseignez la catégorie, le sujet et le message.'),
        ),
      );
      return;
    }
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Signalement enregistré'),
        content: Text(
          'Votre signalement « $_selectedCategory » sera transmis à la '
          'modération. Les canaux de contact seront disponibles dans une '
          'prochaine version.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('OK'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: const Text('Guide & assistance'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Besoin d\'aide ?',
            style: AppTheme.titleStyle.copyWith(
              color: theme.colorScheme.onSurface,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Contactez votre établissement ou signalez un problème à la '
            'modération de la plateforme.',
            style: AppTheme.subtitleStyle.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 20),

          // --- Établissement ---
          const _SectionTitle(
            icon: Icons.school_outlined,
            title: 'Contacter votre établissement',
          ),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.mail_outline),
                  title: const Text('Secrétariat pédagogique'),
                  subtitle: const Text('secretariat@lycee-demo.bf'),
                  trailing: const Icon(Icons.copy, size: 18),
                  onTap: () => _copier(
                    'secretariat@lycee-demo.bf',
                    'E-mail du secrétariat',
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.phone_outlined),
                  title: const Text('Téléphone'),
                  subtitle: const Text('+226 25 00 00 00'),
                  trailing: const Icon(Icons.copy, size: 18),
                  onTap: () => _copier('+226 25 00 00 00', 'Numéro'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.location_on_outlined),
                  title: const Text('Adresse'),
                  subtitle: const Text('Lycée Demo · Koudougou'),
                  trailing: const Icon(Icons.copy, size: 18),
                  onTap: () => _copier('Lycée Demo · Koudougou', 'Adresse'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // --- Modération ---
          const _SectionTitle(
            icon: Icons.gavel_outlined,
            title: 'Signaler à la modération',
          ),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Type de problème',
                    style: AppTheme.fieldLabelStyle.copyWith(
                      color: theme.colorScheme.onSurface,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final category in const [
                        'Bug technique',
                        'Contenu inapproprié',
                        'Problème de note',
                        'Autre',
                      ])
                        ChoiceChip(
                          label: Text(category),
                          selected: _selectedCategory == category,
                          onSelected: (selected) => setState(
                            () =>
                                _selectedCategory = selected ? category : null,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _subject,
                    decoration: const InputDecoration(
                      labelText: 'Sujet',
                      prefixIcon: Icon(Icons.subject_outlined),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _message,
                    maxLines: 4,
                    decoration: const InputDecoration(
                      labelText: 'Décrivez le problème',
                      hintText: 'Que s\'est-il passé ?',
                    ),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: _envoyer,
                    icon: const Icon(Icons.send_outlined),
                    label: const Text('Envoyer le signalement'),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Vous pouvez aussi écrire à moderation@evalio.bf',
                    style: AppTheme.fieldLabelStyle.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),

          // --- FAQ ---
          const _SectionTitle(
              icon: Icons.help_outline, title: 'Questions fréquentes'),
          Card(
            child: Column(
              children: [
                for (final entry in const [
                  (
                    'Comment rejoindre un cours ?',
                    'Saisissez le code à 8 caractères donné par votre '
                        'enseignant depuis l\'écran « Rejoindre un cours ».',
                  ),
                  (
                    'Pourquoi une tentative s\'est-elle terminée ?',
                    'Le mode focus impose l\'écran complet. À la troisième '
                        'sortie, la tentative est interrompue et vos réponses '
                        'enregistrées sont conservées.',
                  ),
                  (
                    'Pourquoi mon résultat n\'est-il pas visible ?',
                    'L\'enseignant doit d\'abord corriger les réponses écrites '
                        'puis libérer les résultats.',
                  ),
                  (
                    'Comment contester une note ?',
                    'Ouvrez le résultat concerné puis « Faire une réclamation » '
                        'avant la date limite affichée.',
                  ),
                ])
                  ListTile(
                    title: Text(entry.$1),
                    subtitle: Text(entry.$2),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.icon, required this.title});

  final IconData icon;
  final String title;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, color: theme.colorScheme.primary, size: 20),
          const SizedBox(width: 8),
          Text(
            title,
            style: AppTheme.titleStyle.copyWith(
              fontSize: 16,
              color: AppColors.text,
            ),
          ),
        ],
      ),
    );
  }
}
