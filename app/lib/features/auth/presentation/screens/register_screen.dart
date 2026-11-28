import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/di/get_it.dart';
import '../../domain/repositories/auth_repository.dart';
import '../bloc/auth_bloc.dart';
import '../cubit/register_cubit.dart';

/// SH-03 — Écran de création de compte (étudiant).
///
/// Reprend la disposition de l'overview Figma : logo, titre, champs
/// Nom/Prénom/E-mail/Mot de passe, matricule optionnel et CTA vert.
class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key, this.cubit});

  /// Cubit injecté (tests) ; en production il est créé via `getIt`.
  final RegisterCubit? cubit;

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  RegisterCubit? _injected;
  RegisterCubit? _own;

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
    if (_injected == null) _own?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocProvider<RegisterCubit>.value(
      value: _cubit,
      child: const _RegisterView(),
    );
  }
}

class _RegisterView extends StatefulWidget {
  const _RegisterView();

  @override
  State<_RegisterView> createState() => _RegisterViewState();
}

class _RegisterViewState extends State<_RegisterView> {
  final _lastName = TextEditingController();
  final _firstName = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _studentId = TextEditingController();
  bool _obscure = true;

  @override
  void dispose() {
    _lastName.dispose();
    _firstName.dispose();
    _email.dispose();
    _password.dispose();
    _studentId.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.go('/login'),
        ),
        title: const Text('Créer un compte'),
      ),
      body: SafeArea(
        child: BlocBuilder<RegisterCubit, RegisterState>(
          builder: (context, state) {
            return SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'evalio',
                    textAlign: TextAlign.center,
                    style: theme.textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: theme.colorScheme.primary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Registrez, réussissez et évoluez ensemble',
                    textAlign: TextAlign.center,
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 28),
                  TextField(
                    controller: _lastName,
                    decoration: const InputDecoration(
                      labelText: 'Nom',
                      prefixIcon: Icon(Icons.person_outline),
                    ),
                    onChanged: context.read<RegisterCubit>().lastNameChanged,
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _firstName,
                    decoration: const InputDecoration(
                      labelText: 'Prénom',
                      prefixIcon: Icon(Icons.person_outline),
                    ),
                    onChanged: context.read<RegisterCubit>().firstNameChanged,
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'E-mail',
                      prefixIcon: Icon(Icons.alternate_email),
                    ),
                    onChanged: context.read<RegisterCubit>().emailChanged,
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _password,
                    obscureText: _obscure,
                    decoration: InputDecoration(
                      labelText: 'Mot de passe',
                      prefixIcon: const Icon(Icons.lock_outline),
                      helperText: '10 caractères minimum',
                      suffixIcon: IconButton(
                        icon: Icon(_obscure
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined),
                        onPressed: () => setState(() => _obscure = !_obscure),
                      ),
                    ),
                    onChanged: context.read<RegisterCubit>().passwordChanged,
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _studentId,
                    decoration: const InputDecoration(
                      labelText: 'Numéro étudiant (facultatif)',
                      prefixIcon: Icon(Icons.badge_outlined),
                    ),
                    onChanged: context.read<RegisterCubit>().studentIdChanged,
                  ),
                  if (state.errorMessage != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      state.errorMessage!,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.error,
                      ),
                    ),
                  ],
                  const SizedBox(height: 28),
                  FilledButton(
                    onPressed: state.isSubmitting
                        ? null
                        : () => context.read<RegisterCubit>().submit(),
                    child: state.isSubmitting
                        ? const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Créer mon compte  →'),
                  ),
                  const SizedBox(height: 16),
                  TextButton(
                    onPressed: () => context.go('/login'),
                    child:
                        const Text('Vous avez déjà un compte ? Se connecter'),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
