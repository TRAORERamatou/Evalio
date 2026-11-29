import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/top_bar_actions.dart';

/// Une section d'un document légal (titre + paragraphe).
class LegalSection {
  const LegalSection({required this.title, required this.body});

  final String title;
  final String body;
}

/// Affichage générique des textes légaux de démonstration.
///
/// Ces textes décrivent le fonctionnement réel de l'application (stockage
/// local, absence de profil public) et ne constituent pas un contrat juridique.
class LegalDocumentScreen extends StatelessWidget {
  const LegalDocumentScreen({
    super.key,
    required this.title,
    required this.introduction,
    required this.sections,
  });

  final String title;
  final String introduction;
  final List<LegalSection> sections;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: Text(title),
        actions: const [TopBarActions()],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                introduction,
                style: AppTheme.subtitleStyle.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 16),
              ...sections.map(
                (section) => Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          section.title,
                          style: AppTheme.titleStyle.copyWith(fontSize: 16),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          section.body,
                          style: AppTheme.subtitleStyle.copyWith(fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Document de démonstration — version 0.1.0.',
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

/// Conditions générales d'utilisation (texte de démonstration).
class TermsScreen extends StatelessWidget {
  const TermsScreen({super.key});

  static const String title = 'Conditions générales d\'utilisation';

  static const List<LegalSection> sections = [
    LegalSection(
      title: '1. Public concerné',
      body: 'Evalio est réservé aux étudiants inscrits au BIT Koudougou. '
          'Les enseignants utilisent la version web de la plateforme. '
          'Chaque étudiant utilise son compte personnel avec son matricule.',
    ),
    LegalSection(
      title: '2. Utilisation académique',
      body: 'L\'application sert à consulter des cours, participer à des '
          'évaluations, remettre des devoirs et suivre des notes. '
          'Toute tentative de contournement des règles d\'évaluation '
          'peut entraîner la suspension du compte.',
    ),
    LegalSection(
      title: '3. Disponibilité',
      body: 'Certaines fonctions nécessitent une connexion au serveur '
          'de l\'établissement. Les données enregistrées localement '
          'restent consultables hors ligne sur l\'appareil.',
    ),
    LegalSection(
      title: '4. Évolutions',
      body: 'Les présentes conditions sont fournies à titre de démonstration '
          'et pourront être remplacées par le texte officiel de '
          'l\'établissement avant la mise en production.',
    ),
  ];

  @override
  Widget build(BuildContext context) => const LegalDocumentScreen(
        title: title,
        introduction:
            'En utilisant Evalio, vous acceptez les règles ci-dessous '
            'liées à votre parcours académique.',
        sections: sections,
      );
}

/// Politique de confidentialité (texte de démonstration).
class PrivacyPolicyScreen extends StatelessWidget {
  const PrivacyPolicyScreen({super.key});

  static const String title = 'Politique de confidentialité';

  static const List<LegalSection> sections = [
    LegalSection(
      title: '1. Données collectées',
      body: 'Evalio traite les informations nécessaires à votre parcours : '
          'identité, matricule, cours rejoints, devoirs remis et notes. '
          'Cette version de démonstration n\'utilise aucune donnée réelle '
          'd\'élève.',
    ),
    LegalSection(
      title: '2. Stockage sur l\'appareil',
      body: 'Vos préférences et les informations de profil que vous saisissez '
          'sont conservées localement sur votre téléphone. '
          'Elles ne sont pas synchronisées avec un service tiers.',
    ),
    LegalSection(
      title: '3. Accès aux données',
      body: 'Les notes et les évaluations sont accessibles à l\'étudiant '
          'concerné et aux enseignants de l\'établissement. '
          'Aucune donnée n\'est vendue ni utilisée à des fins publicitaires.',
    ),
    LegalSection(
      title: '4. Suppression',
      body:
          'La suppression du compte sera proposée dans une prochaine version. '
          'En attendant, vous pouvez effacer les données locales en '
          'désinstallant l\'application.',
    ),
  ];

  @override
  Widget build(BuildContext context) => const LegalDocumentScreen(
        title: title,
        introduction: 'Cette politique explique quelles informations Evalio '
            'utilise et comment elles sont conservées.',
        sections: sections,
      );
}
