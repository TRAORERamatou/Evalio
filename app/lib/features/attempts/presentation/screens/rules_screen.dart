import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// ST-05 — Règles avant de commencer la tentative.
///
/// Wireframe : titre, durée/nombre de questions, mode focus, nombre de
/// sorties autorisées, case « Je comprends » et bouton « Commencer ».
class RulesScreen extends StatefulWidget {
  const RulesScreen({
    super.key,
    required this.courseId,
    required this.quizId,
    this.title = 'Test 1',
    this.durationSec = 1800,
    this.questionCount = 20,
    this.focusMode = 'warning',
    this.maxExits = 3,
  });

  final String courseId;
  final String quizId;
  final String title;
  final int durationSec;
  final int questionCount;
  final String focusMode;
  final int maxExits;

  @override
  State<RulesScreen> createState() => _RulesScreenState();
}

class _RulesScreenState extends State<RulesScreen> {
  bool _understood = false;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(widget.title)),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Avant de commencer',
                style: theme.textTheme.headlineSmall,
              ),
              const SizedBox(height: 8),
              Text(
                '${widget.durationSec ~/ 60} min · '
                '${widget.questionCount} questions',
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 24),
              const _RuleRow(
                icon: Icons.fullscreen,
                text: 'L\'écran complet est requis pendant la tentative.',
              ),
              _RuleRow(
                icon: Icons.visibility_off_outlined,
                text: 'Mode focus : ${widget.focusMode}.',
              ),
              _RuleRow(
                icon: Icons.exit_to_app_outlined,
                text: 'La ${widget.maxExits}e sortie met fin au test.',
              ),
              const _RuleRow(
                icon: Icons.phone_outlined,
                text: 'Les appels peuvent compter comme des sorties.',
              ),
              const Spacer(),
              CheckboxListTile(
                value: _understood,
                onChanged: (v) => setState(() => _understood = v ?? false),
                title: const Text('Je comprends les règles'),
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: _understood
                    ? () => context.go(
                          '/courses/${widget.courseId}/quizzes/${widget.quizId}/attempt',
                        )
                    : null,
                child: const Text('Commencer  →'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RuleRow extends StatelessWidget {
  const _RuleRow({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: theme.colorScheme.primary),
          const SizedBox(width: 12),
          Expanded(child: Text(text)),
        ],
      ),
    );
  }
}
