import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import 'live_widgets.dart';

/// États internes du formulaire PIN (ST-17).
enum LiveJoinStatus { idle, submitting, error, joined }

/// ST-17 — Rejoindre un quiz en direct avec le code PIN de l'enseignant.
///
/// Aucune session WebSocket n'est ouverte ici : le callback [onJoin] est
/// injectable (tests, futur bloc live). En son absence, une démo locale
/// accepte tout PIN à six chiffres après un court délai simulé.
class JoinLiveScreen extends StatefulWidget {
  const JoinLiveScreen({
    super.key,
    this.sessionId,
    this.initialPin = '',
    this.initialError,
    this.onJoin,
    this.onJoined,
    this.onBack,
  });

  final String? sessionId;
  final String initialPin;

  /// Message d'erreur affiché dès l'ouverture (utile pour la frame d'erreur).
  final String? initialError;

  /// Retourne `true` si le PIN est accepté, `false` s'il est invalide.
  /// Une exception est affichée comme erreur réseau.
  final Future<bool> Function(String pin)? onJoin;

  /// Appelé après une adhésion réussie (ou un appui sur « Continuer »).
  final ValueChanged<String>? onJoined;
  final VoidCallback? onBack;

  @override
  State<JoinLiveScreen> createState() => _JoinLiveScreenState();
}

class _JoinLiveScreenState extends State<JoinLiveScreen> {
  late final TextEditingController _controller;
  late LiveJoinStatus _status;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialPin);
    _status = widget.initialError != null
        ? LiveJoinStatus.error
        : LiveJoinStatus.idle;
    _errorMessage = widget.initialError;
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<bool> _demoJoin(String pin) async {
    // Simulation courte : pas de gateway /live disponible (PR #28).
    await Future<void>.delayed(const Duration(milliseconds: 250));
    return pin.length == 6 && int.tryParse(pin) != null;
  }

  Future<void> _submit() async {
    final pin = _controller.text.trim();
    if (pin.isEmpty || _status == LiveJoinStatus.submitting) return;

    setState(() {
      _status = LiveJoinStatus.submitting;
      _errorMessage = null;
    });

    try {
      final join = widget.onJoin;
      final accepted = join != null ? await join(pin) : await _demoJoin(pin);
      if (!mounted) return;
      if (accepted) {
        setState(() => _status = LiveJoinStatus.joined);
        widget.onJoined?.call(pin);
      } else {
        setState(() {
          _status = LiveJoinStatus.error;
          _errorMessage = 'Code PIN invalide ou session terminée.';
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _status = LiveJoinStatus.error;
        _errorMessage = 'Impossible de rejoindre le quiz. Vérifiez la '
            'connexion et réessayez.';
      });
    }
  }

  void _continue() => widget.onJoined?.call(_controller.text.trim());

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final submitting = _status == LiveJoinStatus.submitting;
    final joined = _status == LiveJoinStatus.joined;

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: const LiveAppBar(),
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
              LiveHeader(
                title: 'Quiz en direct',
                subtitle: widget.sessionId != null
                    ? 'Session ${widget.sessionId}'
                    : 'Session en direct',
                onBack: widget.onBack,
              ),
              const SizedBox(height: 24),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'Saisissez le code PIN à 6 chiffres affiché par votre '
                        'enseignant.',
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurface,
                        ),
                      ),
                      const SizedBox(height: 20),
                      TextField(
                        controller: _controller,
                        enabled: !submitting && !joined,
                        keyboardType: TextInputType.number,
                        maxLength: 6,
                        textAlign: TextAlign.center,
                        style: AppTheme.titleStyle.copyWith(
                          fontSize: 28,
                          letterSpacing: 10,
                          color: scheme.onSurface,
                        ),
                        decoration: const InputDecoration(
                          hintText: '482917',
                          counterText: '',
                          prefixIcon: Icon(Icons.numbers),
                        ),
                      ),
                      if (_status == LiveJoinStatus.error) ...[
                        const SizedBox(height: 16),
                        _MessageBanner(
                          icon: Icons.error_outline,
                          message: _errorMessage ??
                              'Code PIN invalide ou session terminée.',
                          background: AppColors.errorContainer,
                          foreground: AppColors.error,
                        ),
                      ],
                      if (joined) ...[
                        const SizedBox(height: 16),
                        const _MessageBanner(
                          icon: Icons.check_circle_outline,
                          message: 'Session rejointe. Bonne chance !',
                          background: AppColors.primaryContainer,
                          foreground: AppColors.onPrimaryContainer,
                        ),
                      ],
                      const SizedBox(height: 24),
                      FilledButton(
                        onPressed: submitting
                            ? null
                            : joined
                                ? _continue
                                : _submit,
                        child: submitting
                            ? Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: scheme.onPrimary,
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  const Text('Connexion…'),
                                ],
                              )
                            : Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(joined ? 'Continuer' : 'Rejoindre'),
                                  const SizedBox(width: 8),
                                  const Icon(Icons.arrow_forward, size: 18),
                                ],
                              ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Le code change à chaque session.',
                        textAlign: TextAlign.center,
                        style: AppTheme.subtitleStyle.copyWith(
                          color: scheme.onSurfaceVariant,
                          fontSize: 12,
                        ),
                      ),
                    ],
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

/// Bandeau d'erreur ou de confirmation, calqué sur ST-02.
class _MessageBanner extends StatelessWidget {
  const _MessageBanner({
    required this.icon,
    required this.message,
    required this.background,
    required this.foreground,
  });

  final IconData icon;
  final String message;
  final Color background;
  final Color foreground;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(AppTheme.radiusField),
        ),
        child: Row(
          children: [
            Icon(icon, size: 20, color: foreground),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                message,
                style: AppTheme.subtitleStyle.copyWith(
                  color: foreground,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
      );
}
