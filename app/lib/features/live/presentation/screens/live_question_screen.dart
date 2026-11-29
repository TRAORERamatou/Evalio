import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../domain/entities/live_session.dart';
import 'live_widgets.dart';

/// Formatte un minuteur en `mm:ss` (ex. 12 → « 00:12 »).
String formatLiveDuration(int seconds) {
  final safe = seconds < 0 ? 0 : seconds;
  return '${(safe ~/ 60).toString().padLeft(2, '0')}'
      ':${(safe % 60).toString().padLeft(2, '0')}';
}

/// ST-18 — Question en direct : minuteur, compteur de réponses,
/// quatre propositions A/B/C/D et envoi de la réponse.
///
/// Le décompte peut être piloté de l'extérieur via [countdown] ; sans flux,
/// le temps affiché reste celui de la question de démonstration. Aucune
/// connexion WebSocket n'est ouverte par ce widget.
class LiveQuestionScreen extends StatefulWidget {
  const LiveQuestionScreen({
    super.key,
    required this.sessionId,
    this.question,
    this.selectedIndex,
    this.countdown,
    this.onSubmit,
    this.onBack,
  });

  final String sessionId;

  /// Question affichée ; la démo ST-18 est utilisée à défaut.
  final LiveQuestion? question;

  /// Proposition présélectionnée (utile pour les tests et la reprise).
  final int? selectedIndex;

  /// Flux optionnel de secondes restantes, fourni par le futur bloc live.
  final Stream<int>? countdown;

  /// Appelé avec l'index de la proposition envoyée.
  final ValueChanged<int>? onSubmit;
  final VoidCallback? onBack;

  @override
  State<LiveQuestionScreen> createState() => _LiveQuestionScreenState();
}

class _LiveQuestionScreenState extends State<LiveQuestionScreen> {
  int? _selectedIndex;
  bool _submitted = false;

  LiveQuestion get _question => widget.question ?? LiveQuestion.demo();

  @override
  void initState() {
    super.initState();
    _selectedIndex = widget.selectedIndex;
  }

  void _send() {
    final index = _selectedIndex;
    if (index == null || _submitted) return;
    setState(() => _submitted = true);
    widget.onSubmit?.call(index);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      appBar: const LiveAppBar(),
      body: SafeArea(
        child: StreamBuilder<int>(
          stream: widget.countdown,
          initialData: _question.secondsRemaining,
          builder: (context, snapshot) => SingleChildScrollView(
            padding: const EdgeInsets.only(
              top: 20,
              left: 20,
              right: 20,
              bottom: 32,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                LiveHeader(
                  title: 'Question en direct',
                  subtitle: 'Quiz en direct · ${widget.sessionId}',
                  onBack: widget.onBack,
                  trailing: const LiveStatusPill(label: 'EN DIRECT', dot: true),
                ),
                const SizedBox(height: 20),
                _TimerCard(
                  question: _question,
                  secondsRemaining: snapshot.data ?? _question.secondsRemaining,
                ),
                const SizedBox(height: 16),
                _QuestionCard(question: _question),
                const SizedBox(height: 16),
                for (var i = 0; i < _question.options.length; i += 2) ...[
                  Row(
                    children: [
                      Expanded(
                        child: _OptionTile(
                          letter: _question.letterAt(i),
                          label: _question.options[i],
                          selected: _selectedIndex == i,
                          enabled: !_submitted,
                          onTap: () => _select(i),
                        ),
                      ),
                      const SizedBox(width: 12),
                      if (i + 1 < _question.options.length)
                        Expanded(
                          child: _OptionTile(
                            letter: _question.letterAt(i + 1),
                            label: _question.options[i + 1],
                            selected: _selectedIndex == i + 1,
                            enabled: !_submitted,
                            onTap: () => _select(i + 1),
                          ),
                        )
                      else
                        const Expanded(child: SizedBox.shrink()),
                    ],
                  ),
                  const SizedBox(height: 12),
                ],
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed:
                      _selectedIndex == null || _submitted ? null : _send,
                  icon: Icon(_submitted ? Icons.check : Icons.send, size: 18),
                  label: Text(
                    _submitted ? 'Réponse envoyée' : 'Envoyer ma réponse',
                  ),
                ),
                if (_submitted) ...[
                  const SizedBox(height: 12),
                  Text(
                    'En attente de la clôture de la question…',
                    textAlign: TextAlign.center,
                    style: AppTheme.subtitleStyle.copyWith(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                      fontSize: 12,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _select(int index) {
    if (_submitted) return;
    setState(() => _selectedIndex = index);
  }
}

/// Bandeau Q3 / minuteur / nombre de réponses reçues.
class _TimerCard extends StatelessWidget {
  const _TimerCard({required this.question, required this.secondsRemaining});

  final LiveQuestion question;
  final int secondsRemaining;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final fraction = question.secondsRemaining <= 0
        ? 0.0
        : (secondsRemaining / question.secondsRemaining).clamp(0.0, 1.0);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(AppTheme.radiusButton),
                  ),
                  child: Text(
                    question.id,
                    style: AppTheme.subtitleStyle.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const Spacer(),
                Icon(Icons.schedule, size: 18, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
                Text(
                  formatLiveDuration(secondsRemaining),
                  style: AppTheme.titleStyle.copyWith(
                    fontSize: 22,
                    color:
                        secondsRemaining <= 5 ? scheme.error : scheme.onSurface,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            ClipRRect(
              borderRadius: BorderRadius.circular(AppTheme.radiusButton),
              child: SizedBox(
                height: 8,
                child: ColoredBox(
                  color: scheme.surfaceContainerHighest,
                  child: Align(
                    alignment: Alignment.centerLeft,
                    widthFactor: fraction,
                    child: Container(color: AppColors.primary),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Icon(Icons.groups_outlined,
                    size: 18, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
                Text(
                  '${question.answeredCount} / ${question.totalPlayers} réponses',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Énoncé de la question (solution volontairement masquée).
class _QuestionCard extends StatelessWidget {
  const _QuestionCard({required this.question});

  final LiveQuestion question;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.quiz_outlined,
                    size: 18, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
                Text(
                  'CHOIX UNIQUE',
                  style: AppTheme.fieldLabelStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Text(
              question.statement,
              style: AppTheme.subtitleStyle.copyWith(
                color: scheme.onSurface,
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Tuile A/B/C/D sélectionnable.
class _OptionTile extends StatelessWidget {
  const _OptionTile({
    required this.letter,
    required this.label,
    required this.selected,
    required this.enabled,
    required this.onTap,
  });

  final String letter;
  final String label;
  final bool selected;
  final bool enabled;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: selected ? AppColors.primaryContainer : scheme.surface,
      borderRadius: BorderRadius.circular(AppTheme.radiusField),
      child: InkWell(
        onTap: enabled ? onTap : null,
        borderRadius: BorderRadius.circular(AppTheme.radiusField),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? AppColors.primary : scheme.outline,
              width: selected ? 2 : 1,
            ),
            borderRadius: BorderRadius.circular(AppTheme.radiusField),
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 16,
                backgroundColor: selected
                    ? AppColors.primary
                    : scheme.surfaceContainerHighest,
                child: Text(
                  letter,
                  style: AppTheme.buttonStyle.copyWith(
                    fontSize: 13,
                    color: selected
                        ? AppColors.onPrimary
                        : scheme.onSurfaceVariant,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  label,
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurface,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
