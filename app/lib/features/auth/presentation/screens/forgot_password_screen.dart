import '../../../../../core/widgets/brand_logo.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';

/// Popup/écran — Demande de réinitialisation du mot de passe.
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _email = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(title: const Text('Mot de passe oublié')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const BrandLogo(height: 56),
              const SizedBox(height: 24),
              Text(
                'Saisissez votre e-mail pour recevoir un lien de '
                'réinitialisation.',
                style: AppTheme.subtitleStyle.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 24),
              TextField(
                controller: _email,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(
                  labelText: 'E-mail',
                  hintText: 'amina.test@example.org',
                  prefixIcon: Icon(Icons.alternate_email),
                ),
              ),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () => showDialog<void>(
                  context: context,
                  builder: (context) => AlertDialog(
                    title: const Text('Demande envoyée'),
                    content: Text(
                      'Si un compte existe pour ${_email.text.trim()}, un lien '
                      'de réinitialisation a été envoyé.',
                    ),
                    actions: [
                      TextButton(
                        onPressed: () {
                          context.pop();
                          context.go('/login');
                        },
                        child: const Text('OK'),
                      ),
                    ],
                  ),
                ),
                child: const Text('Envoyer le lien'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
