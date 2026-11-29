import '../../../../../core/widgets/brand_logo.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';

/// SH-01 — Écran de démarrage affiché pendant la vérification de session.
///
/// Évite de montrer brièvement Login/Register à un utilisateur déjà connecté.
class SplashScreen extends StatefulWidget {
  const SplashScreen({
    super.key,
    this.checking,
    this.authenticated,
  });

  final ValueListenable<bool>? checking;
  final ValueListenable<bool>? authenticated;

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  void _onChanged() {
    final checking = widget.checking?.value ?? false;
    if (checking || !mounted) return;
    final authenticated = widget.authenticated?.value ?? false;
    context.go(authenticated ? '/courses' : '/login');
  }

  @override
  void initState() {
    super.initState();
    widget.checking?.addListener(_onChanged);
    // Démarrage sans notifier (ex. test isolé) : aller directement au login.
    if (widget.checking == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _onChanged());
    } else {
      _onChanged();
    }
  }

  @override
  void dispose() {
    widget.checking?.removeListener(_onChanged);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const BrandLogo(height: 96),
            const SizedBox(height: 40),
            Text(
              'Évaluez, corrigez, progressez.',
              style: AppTheme.subtitleStyle.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 32),
            SizedBox(
              width: 120,
              child: LinearProgressIndicator(
                minHeight: 4,
                backgroundColor: theme.colorScheme.surfaceContainerHighest,
                color: theme.colorScheme.primary,
                borderRadius: const BorderRadius.all(Radius.circular(999)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
