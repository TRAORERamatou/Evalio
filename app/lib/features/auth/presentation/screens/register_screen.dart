import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../domain/repositories/auth_repository.dart';
import '../bloc/auth_bloc.dart';
import '../cubit/register_cubit.dart';

/// SH-03 — Création de compte (étudiant), fidèle au frame Figma `1-177`.
class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key, this.cubit});

  /// Cubit injecté (tests) ; en production créé via `getIt`.
  final RegisterCubit? cubit;

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  RegisterCubit? _injected;
  RegisterCubit? _own;

  final _lastName = TextEditingController();
  final _firstName = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _studentId = TextEditingController();
  bool _obscure = true;

  RegisterCubit get _cubit =>
      _injected ??
      (_own ??= RegisterCubit(
        repository: getIt<AuthRepository>(),
        authBloc: getIt<AuthBloc>(),
      ));

  @override
  void initState() {
    super.initState();
    _injected = widget.cubit;
  }

  @override
  void dispose() {
    _lastName.dispose();
    _firstName.dispose();
    _email.dispose();
    _password.dispose();
    _studentId.dispose();
    if (_injected == null) _own?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return BlocProvider<RegisterCubit>.value(
      value: _cubit,
      child: Scaffold(
        backgroundColor: theme.scaffoldBackgroundColor,
        body: SafeArea(
          child: BlocBuilder<RegisterCubit, RegisterState>(
            builder: (context, state) {
              return SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 32),
                    Image.asset(
                      'assets/images/evalio-logo.png',
                      height: 72,
                      fit: BoxFit.contain,
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'Créer un compte',
                      style: AppTheme.titleStyle.copyWith(
                        color: theme.colorScheme.onSurface,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Rejoignez l\'espace d\'évaluation académique',
                      style: AppTheme.subtitleStyle.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 28),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            _Field(
                              label: 'Nom',
                              controller: _lastName,
                              hint: 'Sawadogo',
                              icon: Icons.person_outline,
                              valid: _lastName.text.trim().isNotEmpty,
                              onChanged: _cubit.lastNameChanged,
                            ),
                            const SizedBox(height: 20),
                            _Field(
                              label: 'Prénoms',
                              controller: _firstName,
                              hint: 'Aminata',
                              icon: Icons.person_outline,
                              valid: _firstName.text.trim().isNotEmpty,
                              onChanged: _cubit.firstNameChanged,
                            ),
                            const SizedBox(height: 20),
                            _Field(
                              label: 'E-mail',
                              labelTrailing: 'ERREUR',
                              controller: _email,
                              hint: 'amina.sawadogo@invalide',
                              icon: Icons.alternate_email,
                              error: _email.text.isNotEmpty &&
                                  !_email.text.contains('@'),
                              keyboardType: TextInputType.emailAddress,
                              onChanged: _cubit.emailChanged,
                            ),
                            if (state.errorMessage != null) ...[
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Icon(Icons.info_outline,
                                      size: 16, color: theme.colorScheme.error),
                                  const SizedBox(width: 6),
                                  Expanded(
                                    child: Text(
                                      state.errorMessage!,
                                      style: AppTheme.subtitleStyle.copyWith(
                                        color: theme.colorScheme.error,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                            const SizedBox(height: 20),
                            Text(
                              'Mot de passe',
                              style: AppTheme.subtitleStyle.copyWith(
                                fontWeight: FontWeight.w600,
                                color: theme.colorScheme.onSurface,
                              ),
                            ),
                            const SizedBox(height: 8),
                            TextField(
                              controller: _password,
                              obscureText: _obscure,
                              decoration: InputDecoration(
                                hintText: '••••••••••••',
                                prefixIcon: const Icon(Icons.lock_outline),
                                suffixIcon: IconButton(
                                  icon: Icon(_obscure
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined),
                                  onPressed: () =>
                                      setState(() => _obscure = !_obscure),
                                ),
                                helperText: '10 caractères minimum',
                              ),
                              onChanged: _cubit.passwordChanged,
                            ),
                            const SizedBox(height: 20),
                            Text(
                              'Matricule (facultatif)',
                              style: AppTheme.subtitleStyle.copyWith(
                                color: theme.colorScheme.onSurface,
                              ),
                            ),
                            const SizedBox(height: 8),
                            TextField(
                              controller: _studentId,
                              decoration: const InputDecoration(
                                hintText: 'Ex. ETU-2024-98A',
                                prefixIcon: Icon(Icons.badge_outlined),
                              ),
                              onChanged: _cubit.studentIdChanged,
                            ),
                            const SizedBox(height: 28),
                            FilledButton(
                              onPressed:
                                  state.isSubmitting ? null : _cubit.submit,
                              child: state.isSubmitting
                                  ? const SizedBox(
                                      height: 20,
                                      width: 20,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: AppColors.onPrimary,
                                      ),
                                    )
                                  : const Row(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        Text('Créer mon compte'),
                                        SizedBox(width: 8),
                                        Icon(Icons.arrow_forward, size: 18),
                                      ],
                                    ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          'Vous avez déjà un compte ? ',
                          style: AppTheme.subtitleStyle.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                        TextButton(
                          onPressed: () => context.go('/login'),
                          child: const Text(
                            'Se connecter',
                            style:
                                TextStyle(decoration: TextDecoration.underline),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _Field extends StatelessWidget {
  const _Field({
    required this.label,
    required this.controller,
    required this.hint,
    required this.icon,
    required this.onChanged,
    this.valid = false,
    this.error = false,
    this.labelTrailing,
    this.keyboardType,
  });

  final String label;
  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final ValueChanged<String> onChanged;
  final bool valid;
  final bool error;
  final String? labelTrailing;
  final TextInputType? keyboardType;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              label,
              style: AppTheme.subtitleStyle.copyWith(
                fontWeight: FontWeight.w600,
                color: theme.colorScheme.onSurface,
              ),
            ),
            if (labelTrailing != null)
              Text(
                labelTrailing!,
                style: AppTheme.fieldLabelStyle.copyWith(
                  color: theme.colorScheme.error,
                ),
              ),
          ],
        ),
        const SizedBox(height: 8),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          decoration: InputDecoration(
            hintText: hint,
            prefixIcon: Icon(icon),
            suffixIcon: error
                ? Icon(Icons.error, color: theme.colorScheme.error)
                : valid
                    ? Icon(Icons.check_circle, color: theme.colorScheme.primary)
                    : null,
          ),
          onChanged: onChanged,
        ),
      ],
    );
  }
}
