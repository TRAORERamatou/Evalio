import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/missing_badge.dart';
import '../../data/datasources/profile_local_data_source.dart';
import '../../domain/entities/profile_details.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../../domain/entities/user.dart';

/// SH-05 — Profil utilisateur, fidèle au frame Figma `1-2`.
///
/// En-tête logo + notifications + avatar, carte identité (initiales, nom,
/// rôle, promo, année en cours), coordonnées, établissement, informations à
/// compléter, raccourcis, guide, historique, déconnexion et bottom nav.
///
/// Les données de session viennent de [AuthBloc] ; les champs étendus sont
/// lus dans le stockage local et rafraîchis après une édition.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, this.dataSource});

  /// Source locale injectable pour les tests.
  final ProfileLocalDataSource? dataSource;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late final ProfileLocalDataSource _source;
  ProfileDetails _stored = const ProfileDetails();

  @override
  void initState() {
    super.initState();
    _source = widget.dataSource ?? ProfileLocalDataSource();
    ProfileLocalDataSource.revision.addListener(_onRevision);
    _loadStored();
  }

  @override
  void dispose() {
    ProfileLocalDataSource.revision.removeListener(_onRevision);
    super.dispose();
  }

  void _onRevision() => _loadStored();

  Future<void> _loadStored() async {
    try {
      final stored = await _source.read();
      if (!mounted) return;
      setState(() => _stored = stored ?? const ProfileDetails());
    } catch (_) {
      // Pas de stockage local disponible : les données de la session suffisent.
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      backgroundColor: theme.scaffoldBackgroundColor,
      appBar: AppBar(
        title: Image.asset('assets/images/evalio-logo.png', height: 32),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_outlined),
            tooltip: 'Modifier le profil',
            onPressed: () => context.push('/profile/edit'),
          ),
          IconButton(
            icon: const Icon(Icons.notifications_none_outlined),
            tooltip: 'Notifications',
            onPressed: () => context.push('/notifications'),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: CircleAvatar(
              backgroundColor: theme.colorScheme.primaryContainer,
              child: Icon(Icons.person,
                  color: theme.colorScheme.onPrimaryContainer),
            ),
          ),
        ],
      ),
      body: BlocBuilder<AuthBloc, AuthState>(
        builder: (context, state) {
          if (state is! Authenticated) {
            return const Center(child: CircularProgressIndicator());
          }
          final user = state.user;
          final profile = _stored.mergeFromUser(user);
          final missing = profile.missingFields;
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Profil ${_roleLabel(user.role)}',
                  style: AppTheme.titleStyle.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 12),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 20,
                      vertical: 24,
                    ),
                    child: Column(
                      children: [
                        Stack(
                          alignment: Alignment.bottomRight,
                          children: [
                            CircleAvatar(
                              radius: 52,
                              backgroundColor:
                                  theme.colorScheme.primaryContainer,
                              child: Text(
                                _initials(
                                  profile.firstName,
                                  profile.lastName,
                                ),
                                style: AppTheme.titleStyle.copyWith(
                                  fontSize: 34,
                                  color: theme.colorScheme.onPrimaryContainer,
                                ),
                              ),
                            ),
                            CircleAvatar(
                              radius: 14,
                              backgroundColor: theme.colorScheme.primary,
                              child: Icon(
                                Icons.settings,
                                size: 14,
                                color: theme.colorScheme.onPrimary,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          '${profile.firstName} ${profile.lastName}'.trim(),
                          style: AppTheme.titleStyle,
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            _Chip(
                              label: _roleLabel(user.role),
                              icon: Icons.circle,
                            ),
                            const SizedBox(width: 8),
                            _Chip(
                              label: profile.promotion.isEmpty
                                  ? 'PROMO À compléter'
                                  : 'PROMO ${profile.promotion.toUpperCase()}',
                            ),
                          ],
                        ),
                        const SizedBox(height: 20),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.surfaceContainerHighest,
                            borderRadius:
                                BorderRadius.circular(AppTheme.radiusField),
                          ),
                          child: Row(
                            children: [
                              CircleAvatar(
                                backgroundColor: theme.colorScheme.surface,
                                child: Icon(
                                  Icons.school_outlined,
                                  color: theme.colorScheme.primary,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text(
                                      'ANNÉE EN COURS',
                                      style: AppTheme.fieldLabelStyle,
                                    ),
                                    Text(
                                      profile.studyYear.isEmpty
                                          ? 'À compléter'
                                          : profile.studyYear,
                                    ),
                                  ],
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 4,
                                ),
                                decoration: const BoxDecoration(
                                  color: AppColors.primary,
                                  borderRadius:
                                      BorderRadius.all(Radius.circular(999)),
                                ),
                                child: const Text(
                                  'Actif',
                                  style: TextStyle(
                                    color: AppColors.onPrimary,
                                    fontWeight: FontWeight.w700,
                                    fontSize: 12,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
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
                              child: Icon(Icons.contact_mail_outlined,
                                  color: theme.colorScheme.onSurface),
                            ),
                            const SizedBox(width: 12),
                            Text(
                              'Coordonnées',
                              style: AppTheme.titleStyle.copyWith(fontSize: 16),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        _InfoTile(
                          label: 'E-MAIL INSTITUTIONNEL',
                          value: profile.email,
                          icon: Icons.mail_outline,
                        ),
                        _InfoTile(
                          label: 'MATRICULE ÉTUDIANT',
                          value: profile.studentId.isEmpty
                              ? 'À compléter'
                              : profile.studentId,
                          icon: Icons.fingerprint,
                          missing: profile.studentId.isEmpty,
                        ),
                        if (profile.phone.isNotEmpty)
                          _InfoTile(
                            label: 'TÉLÉPHONE',
                            value: profile.phone,
                            icon: Icons.phone_outlined,
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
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
                              child: Icon(Icons.account_balance,
                                  color: theme.colorScheme.onSurface),
                            ),
                            const SizedBox(width: 12),
                            Text(
                              'Établissement',
                              style: AppTheme.titleStyle.copyWith(fontSize: 16),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.surfaceContainerHighest,
                            borderRadius:
                                BorderRadius.circular(AppTheme.radiusField),
                          ),
                          child: Row(
                            children: [
                              CircleAvatar(
                                backgroundColor: theme.colorScheme.surface,
                                child: Icon(Icons.apartment,
                                    color: theme.colorScheme.primary),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  profile.school.isEmpty
                                      ? 'À compléter'
                                      : profile.school,
                                ),
                              ),
                              if (profile.school.isEmpty)
                                const MissingBadge()
                              else
                                const Icon(Icons.open_in_new, size: 18),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                if (missing.isNotEmpty) ...[
                  const SizedBox(height: 12),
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
                                child: Icon(Icons.assignment_outlined,
                                    color: theme.colorScheme.onSurface),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  'Informations à compléter',
                                  style: AppTheme.titleStyle.copyWith(
                                    fontSize: 16,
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
                          const SizedBox(height: 10),
                          ...missing.map(
                            (label) => Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: Row(
                                children: [
                                  Icon(Icons.circle_outlined,
                                      size: 14,
                                      color:
                                          theme.colorScheme.onSurfaceVariant),
                                  const SizedBox(width: 8),
                                  Expanded(child: Text(label)),
                                  const MissingBadge(),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          FilledButton.icon(
                            onPressed: () => context.push('/profile/edit'),
                            icon: const Icon(Icons.edit_outlined),
                            label: const Text('Compléter mon profil'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: _Shortcut(
                        icon: Icons.translate,
                        label: 'Préférences\nFrançais',
                        onTap: () => context.push('/help'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _Shortcut(
                        icon: Icons.settings_outlined,
                        label: 'Paramètres\n& à propos',
                        onTap: () => context.push('/history'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Card(
                  child: Column(
                    children: [
                      ListTile(
                        leading: const Icon(Icons.help_outline),
                        title: const Text('Guide & assistance Evalio'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push('/help'),
                      ),
                      ListTile(
                        leading: const Icon(Icons.history),
                        title: const Text('Historique d\'accès et révisions'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push('/history'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () =>
                      context.read<AuthBloc>().add(const AuthLoggedOut()),
                  icon: const Icon(Icons.logout),
                  label: const Text('Se déconnecter'),
                ),
                const SizedBox(height: 12),
                Text(
                  'Evalio Académique v2.4 · Session sécurisée',
                  style: AppTheme.subtitleStyle.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 24),
              ],
            ),
          );
        },
      ),
    );
  }

  static String _initials(String firstName, String lastName) {
    final a = firstName.isNotEmpty ? firstName[0] : '?';
    final b = lastName.isNotEmpty ? lastName[0] : '';
    return '$a$b'.toUpperCase();
  }

  static String _roleLabel(UserRole role) {
    switch (role) {
      case UserRole.teacher:
        return 'Enseignant';
      case UserRole.admin:
        return 'Administrateur';
      case UserRole.superAdmin:
        return 'Super administrateur';
      case UserRole.student:
        return 'Étudiant';
    }
  }
}

class _Chip extends StatelessWidget {
  const _Chip({required this.label, this.icon});

  final String label;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: theme.colorScheme.surfaceContainerHighest,
        borderRadius: const BorderRadius.all(Radius.circular(999)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 10, color: theme.colorScheme.primary),
            const SizedBox(width: 6),
          ],
          Text(
            label,
            style: AppTheme.fieldLabelStyle.copyWith(fontSize: 11),
          ),
        ],
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  const _InfoTile({
    required this.label,
    required this.value,
    required this.icon,
    this.missing = false,
  });

  final String label;
  final String value;
  final IconData icon;
  final bool missing;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusField),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: AppTheme.fieldLabelStyle),
                const SizedBox(height: 2),
                Text(value, style: AppTheme.subtitleStyle),
              ],
            ),
          ),
          if (missing)
            const MissingBadge()
          else
            Icon(icon, color: Theme.of(context).colorScheme.onSurfaceVariant),
        ],
      ),
    );
  }
}

class _Shortcut extends StatelessWidget {
  const _Shortcut(
      {required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(AppTheme.radiusCard),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 20),
            const SizedBox(height: 8),
            Text(
              label,
              style: AppTheme.fieldLabelStyle.copyWith(fontSize: 11),
            ),
          ],
        ),
      ),
    );
  }
}
