import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/missing_badge.dart';
import '../../data/datasources/profile_local_data_source.dart';
import '../../domain/entities/profile_details.dart';
import '../../domain/entities/user.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_state.dart';

/// Édition du profil étudiant (étudiants uniquement).
///
/// Pré-rempli avec l'utilisateur authentifié puis avec les éventuelles
/// informations déjà enregistrées localement. Les champs vides sont signalés
/// par un badge « À compléter » et comptés en haut de l'écran.
class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({
    super.key,
    this.user,
    this.dataSource,
  });

  /// Utilisateur injecté, principalement pour les tests. À défaut, le profil
  /// est lu dans [AuthBloc].
  final User? user;

  /// Source locale injectable pour les tests.
  final ProfileLocalDataSource? dataSource;

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();

  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _email = TextEditingController();
  final _studentId = TextEditingController();
  final _school = TextEditingController();
  final _promotion = TextEditingController();
  final _studyYear = TextEditingController();
  final _phone = TextEditingController();

  late final ProfileLocalDataSource _source;
  User? _sessionUser;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _sessionUser = widget.user ?? _readSessionUser();
    _source = widget.dataSource ?? ProfileLocalDataSource();
    final initial = _sessionUser == null
        ? const ProfileDetails()
        : ProfileDetails.fromUser(_sessionUser!);
    _apply(initial);
    _loadStored();
  }

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    _email.dispose();
    _studentId.dispose();
    _school.dispose();
    _promotion.dispose();
    _studyYear.dispose();
    _phone.dispose();
    super.dispose();
  }

  /// Lit l'utilisateur courant sans s'abonner au BLoC : les contrôleurs ne
  /// doivent pas être réinitialisés à chaque changement d'état.
  User? _readSessionUser() {
    try {
      final state = context.read<AuthBloc>().state;
      return state is Authenticated ? state.user : null;
    } catch (_) {
      // Écran utilisé sans BLoC (test ou aperçu) : formulaire vierge.
      return null;
    }
  }

  Future<void> _loadStored() async {
    try {
      final stored = await _source.read();
      if (!mounted || stored == null) return;
      final resolved =
          _sessionUser == null ? stored : stored.mergeFromUser(_sessionUser!);
      setState(() => _apply(resolved));
    } catch (_) {
      // Stockage indisponible : on conserve les données de la session.
    }
  }

  void _apply(ProfileDetails details) {
    _firstName.text = details.firstName;
    _lastName.text = details.lastName;
    _email.text = details.email;
    _studentId.text = details.studentId;
    _school.text = details.school;
    _promotion.text = details.promotion;
    _studyYear.text = details.studyYear;
    _phone.text = details.phone;
  }

  ProfileDetails _current() => ProfileDetails(
        firstName: _firstName.text.trim(),
        lastName: _lastName.text.trim(),
        email: _email.text.trim(),
        studentId: _studentId.text.trim(),
        school: _school.text.trim(),
        promotion: _promotion.text.trim(),
        studyYear: _studyYear.text.trim(),
        phone: _phone.text.trim(),
      );

  String? _required(String? value, String label) {
    if (value == null || value.trim().isEmpty) return '$label est obligatoire';
    return null;
  }

  String? _validateEmail(String? value) {
    final email = value?.trim() ?? '';
    if (email.isEmpty) return 'E-mail obligatoire';
    final regex = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
    if (!regex.hasMatch(email)) return 'E-mail invalide';
    return null;
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      await _source.save(_current());
      if (!mounted) return;
      messenger.showSnackBar(
        const SnackBar(content: Text('Profil enregistré localement')),
      );
      _close();
    } catch (_) {
      if (!mounted) return;
      messenger.showSnackBar(
        const SnackBar(content: Text('Enregistrement impossible')),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  /// Retour via GoRouter si disponible, sinon via le Navigator local (tests).
  void _close() {
    final router = GoRouter.maybeOf(context);
    if (router != null) {
      router.pop();
      return;
    }
    final navigator = Navigator.of(context);
    if (navigator.canPop()) navigator.pop();
  }

  void _refresh() => setState(() {});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final profile = _current();
    final missing = profile.missingFields;

    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(title: const Text('Modifier mon profil')),
      body: Form(
        key: _formKey,
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              backgroundColor:
                                  theme.colorScheme.surfaceContainerHighest,
                              child: Icon(Icons.person_outline,
                                  color: theme.colorScheme.onSurface),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                'Complétez votre profil',
                                style: AppTheme.titleStyle.copyWith(
                                  fontSize: 18,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          profile.missingSummary,
                          style: AppTheme.subtitleStyle.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                        if (missing.isNotEmpty) ...[
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            runSpacing: 6,
                            children: [
                              for (final label in missing)
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: theme
                                        .colorScheme.surfaceContainerHighest,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(Icons.circle_outlined,
                                          size: 12,
                                          color: theme
                                              .colorScheme.onSurfaceVariant),
                                      const SizedBox(width: 6),
                                      Text(
                                        label,
                                        style:
                                            AppTheme.fieldLabelStyle.copyWith(
                                          fontSize: 11,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _Field(
                          label: 'Prénom',
                          controller: _firstName,
                          hint: 'Aminata',
                          icon: Icons.person_outline,
                          missing: _firstName.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                          validator: (value) => _required(value, 'Le prénom'),
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'Nom',
                          controller: _lastName,
                          hint: 'Sawadogo',
                          icon: Icons.person_outline,
                          missing: _lastName.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                          validator: (value) => _required(value, 'Le nom'),
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'E-mail',
                          controller: _email,
                          hint: 'amina.sawadogo@bit.edu.bf',
                          icon: Icons.alternate_email,
                          keyboardType: TextInputType.emailAddress,
                          missing: _email.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                          validator: _validateEmail,
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'Matricule',
                          controller: _studentId,
                          hint: 'ETU-2024-98A',
                          icon: Icons.badge_outlined,
                          missing: _studentId.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'Établissement',
                          controller: _school,
                          hint: 'Burkina Institute of Technology',
                          icon: Icons.account_balance_outlined,
                          missing: _school.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'Promotion',
                          controller: _promotion,
                          hint: 'CS27',
                          icon: Icons.school_outlined,
                          missing: _promotion.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'Année d\'études',
                          controller: _studyYear,
                          hint: 'Licence 2',
                          icon: Icons.calendar_today_outlined,
                          missing: _studyYear.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                        ),
                        const SizedBox(height: 20),
                        _Field(
                          label: 'Téléphone',
                          controller: _phone,
                          hint: '+226 00 00 00 00',
                          icon: Icons.phone_outlined,
                          keyboardType: TextInputType.phone,
                          missing: _phone.text.trim().isEmpty,
                          onChanged: (_) => _refresh(),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                FilledButton.icon(
                  onPressed: _saving ? null : _save,
                  icon: const Icon(Icons.save_outlined),
                  label: Text(_saving ? 'Enregistrement…' : 'Enregistrer'),
                ),
                const SizedBox(height: 12),
                Text(
                  'Aucun serveur de mise à jour n\'est disponible : les '
                  'modifications sont conservées sur cet appareil.',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                    fontSize: 12,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 24),
              ],
            ),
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
    required this.missing,
    required this.onChanged,
    this.keyboardType,
    this.validator,
  });

  final String label;
  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final bool missing;
  final ValueChanged<String> onChanged;
  final TextInputType? keyboardType;
  final String? Function(String?)? validator;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Text(
              label,
              style: AppTheme.subtitleStyle.copyWith(
                fontWeight: FontWeight.w600,
                color: theme.colorScheme.onSurface,
              ),
            ),
            const Spacer(),
            if (missing) const MissingBadge(),
          ],
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          validator: validator,
          decoration: InputDecoration(
            hintText: hint,
            prefixIcon: Icon(icon),
          ),
          onChanged: onChanged,
        ),
      ],
    );
  }
}
