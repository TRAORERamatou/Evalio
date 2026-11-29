import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';

/// Écran ST-15 : formulaire de réclamation pédagogique.
///
/// L'envoi n'est pas encore branché (pas d'endpoint `/appeals`) : la
/// soumission valide affiche un dialogue « à venir ». Les libellés de la
/// question concernée sont parameterisables pour une future intégration.
class AppealFormScreen extends StatefulWidget {
  const AppealFormScreen({
    super.key,
    this.courseTitle = 'Développement mobile',
    this.quizTitle = 'Devoir 1',
    this.questionLabel = 'Q9 Rédigée',
    this.questionTitle = 'Architecture MVVM et injection de dépendances',
  });

  final String courseTitle;
  final String quizTitle;
  final String questionLabel;
  final String questionTitle;

  @override
  State<AppealFormScreen> createState() => _AppealFormScreenState();
}

class _AppealFormScreenState extends State<AppealFormScreen> {
  static const int _maxLength = 2000;

  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();
  final TextEditingController _subjectController = TextEditingController();
  final TextEditingController _reasonController = TextEditingController();
  final TextEditingController _messageController = TextEditingController();

  static const List<String> _reasons = <String>[
    'Correction de note',
    'Question ambiguë',
    'Problème technique',
    'Autre motif',
  ];

  @override
  void dispose() {
    _subjectController.dispose();
    _reasonController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  /// Sélecteur de motif en bottom sheet (compatible Flutter 3.29).
  void _showReasonPicker() {
    final scheme = Theme.of(context).colorScheme;
    showModalBottomSheet<String>(
      context: context,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.all(20),
              child: Text(
                'Choisir un motif',
                style: AppTheme.titleStyle.copyWith(
                  color: scheme.onSurface,
                  fontSize: 18,
                ),
              ),
            ),
            for (final reason in _reasons)
              ListTile(
                title: Text(reason),
                trailing: _reasonController.text == reason
                    ? Icon(Icons.check, color: scheme.primary)
                    : null,
                onTap: () => Navigator.of(sheetContext).pop(reason),
              ),
          ],
        ),
      ),
    ).then((value) {
      if (value != null && mounted) {
        setState(() => _reasonController.text = value);
      }
    });
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Envoi bientôt disponible'),
        content: const Text(
          'L\'API des réclamations n\'est pas encore branchée. Votre '
          'demande sera disponible prochainement.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Compris'),
          ),
        ],
      ),
    );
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
        title: Image.asset('assets/images/evalio-logo.png', height: 32),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: CircleAvatar(
              backgroundColor: scheme.surfaceContainerHighest,
              child: Text(
                'AS',
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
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
                  CircleAvatar(
                    backgroundColor: scheme.surface,
                    child: IconButton(
                      icon: const Icon(Icons.arrow_back),
                      tooltip: 'Retour',
                      onPressed: () => Navigator.of(context).maybePop(),
                    ),
                  ),
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      color: scheme.primaryContainer,
                      borderRadius:
                          BorderRadius.circular(AppTheme.radiusButton),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            color: scheme.primary,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 7),
                        Text(
                          'En cours de correction',
                          style: AppTheme.subtitleStyle.copyWith(
                            color: scheme.onPrimaryContainer,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              Text(
                'Nouvelle réclamation',
                style: AppTheme.titleStyle.copyWith(
                  color: scheme.onSurface,
                  fontSize: 18,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '${widget.quizTitle} · ${widget.courseTitle}',
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 20),
              _AppealPeriodCard(scheme: scheme),
              const SizedBox(height: 24),
              _QuestionCard(
                scheme: scheme,
                label: widget.questionLabel,
                title: widget.questionTitle,
              ),
              const SizedBox(height: 24),
              Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _label('MATIÈRE / DEVOIR', scheme),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _subjectController,
                      decoration: InputDecoration(
                        hintText: '${widget.quizTitle} · ${widget.courseTitle}',
                        prefixIcon: const Icon(Icons.menu_book_outlined),
                      ),
                      validator: (value) =>
                          (value == null || value.trim().isEmpty)
                              ? 'Indiquez le devoir concerné.'
                              : null,
                    ),
                    const SizedBox(height: 20),
                    _label('MOTIF', scheme),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _reasonController,
                      readOnly: true,
                      onTap: _showReasonPicker,
                      decoration: const InputDecoration(
                        hintText: 'Choisir un motif',
                        prefixIcon: Icon(Icons.category_outlined),
                        suffixIcon: Icon(Icons.arrow_drop_down),
                      ),
                      validator: (value) => (value == null || value.isEmpty)
                          ? 'Choisissez un motif.'
                          : null,
                    ),
                    const SizedBox(height: 24),
                    Row(
                      children: [
                        Expanded(
                          child:
                              _label('VOTRE ARGUMENTATION PÉDAGOGIQUE', scheme),
                        ),
                        Icon(
                          Icons.format_align_left,
                          size: 18,
                          color: scheme.onSurfaceVariant,
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _messageController,
                      maxLines: 6,
                      maxLength: _maxLength,
                      decoration: const InputDecoration(
                        hintText:
                            'Soyez précis et constructif en vous référant aux '
                            'critères du barème.',
                        alignLabelWithHint: true,
                      ),
                      validator: (value) => (value == null ||
                              value.trim().length < 10)
                          ? 'Développez votre argumentation (10 caractères minimum).'
                          : null,
                    ),
                    const SizedBox(height: 12),
                    _AttachmentCard(
                      scheme: scheme,
                      onTap: () => showDialog<void>(
                        context: context,
                        builder: (dialogContext) => AlertDialog(
                          title: const Text('Fonctionnalité à venir'),
                          content: const Text(
                            'L\'ajout de pièce jointe sera disponible '
                            'prochainement.',
                          ),
                          actions: [
                            TextButton(
                              onPressed: () =>
                                  Navigator.of(dialogContext).pop(),
                              child: const Text('Compris'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: _submit,
                icon: const Icon(Icons.send_outlined),
                label: const Text('Envoyer la réclamation'),
              ),
              const SizedBox(height: 12),
              Text(
                'Une notification de confirmation vous sera transmise par e-mail.',
                style: AppTheme.subtitleStyle.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _label(String text, ColorScheme scheme) => Text(
        text,
        style: AppTheme.fieldLabelStyle.copyWith(
          color: scheme.onSurfaceVariant,
        ),
      );
}

/// Bannière sombre « période de recours active » du frame ST-15.
class _AppealPeriodCard extends StatelessWidget {
  const _AppealPeriodCard({required this.scheme});

  final ColorScheme scheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.onPrimaryContainer,
        borderRadius: BorderRadius.circular(AppTheme.radiusCard),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.schedule, color: scheme.primary, size: 20),
              const SizedBox(width: 10),
              const Expanded(
                child: Text(
                  'Période de recours active',
                  style: TextStyle(
                    fontFamily: AppTheme.fontFamily,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: AppColors.darkOnSurface,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: AppColors.success.withValues(alpha: 0.45),
                  borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                ),
                child: const Text(
                  'EN COURS',
                  style: TextStyle(
                    fontFamily: AppTheme.fontFamily,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: AppColors.primary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          const Text.rich(
            TextSpan(
              style: TextStyle(
                fontFamily: AppTheme.fontFamily,
                fontSize: 13,
                color: AppColors.darkOnSurfaceVariant,
              ),
              children: [
                TextSpan(text: 'Date limite : '),
                TextSpan(
                  text: '18 déc., 23:59',
                  style: TextStyle(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'Votre enseignant s\'engage à réexaminer votre copie sous 48h '
            'ouvrées.',
            style: TextStyle(
              fontFamily: AppTheme.fontFamily,
              fontSize: 13,
              color: AppColors.darkOnSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

/// Encadré « question concernée » verrouillée du frame ST-15.
class _QuestionCard extends StatelessWidget {
  const _QuestionCard({
    required this.scheme,
    required this.label,
    required this.title,
  });

  final ColorScheme scheme;
  final String label;
  final String title;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(
                  'QUESTION CONCERNÉE',
                  style: AppTheme.fieldLabelStyle.copyWith(
                    color: scheme.onSurface,
                  ),
                ),
                const Spacer(),
                Icon(Icons.lock_outline,
                    size: 14, color: scheme.onSurfaceVariant),
                const SizedBox(width: 4),
                Text(
                  'Verrouillée',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        label,
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontSize: 12,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        title,
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '3,5 / 5 pts',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: scheme.onSurface,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.warningContainer,
                        borderRadius:
                            BorderRadius.circular(AppTheme.radiusButton),
                      ),
                      child: Text(
                        'Partiel',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(
              '« Bien, il manque les tests. » — M. Laurent',
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurfaceVariant,
                fontStyle: FontStyle.italic,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Ligne « joindre une capture » (sélecteur de fichier à brancher).
class _AttachmentCard extends StatelessWidget {
  const _AttachmentCard({required this.scheme, required this.onTap});

  final ColorScheme scheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: scheme.surfaceContainerHighest,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Icon(Icons.attach_file, color: scheme.onSurfaceVariant),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Joindre une capture',
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Format PDF, PNG, JPG (facultatif)',
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            TextButton(onPressed: onTap, child: const Text('Parcourir')),
          ],
        ),
      ),
    );
  }
}
