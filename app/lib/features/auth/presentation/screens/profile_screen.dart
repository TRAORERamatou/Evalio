import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../../domain/entities/user.dart';

/// SH-05 — Profil utilisateur.
///
/// Affiche la session courante ([AuthBloc]) et les informations du compte,
/// avec accès aux réclamations, au guide et à la déconnexion.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('evalio'),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            tooltip: 'Notifications',
            onPressed: () => context.push('/notifications'),
          ),
          const Padding(
            padding: EdgeInsets.only(right: 16),
            child:
                CircleAvatar(radius: 16, child: Icon(Icons.person, size: 18)),
          ),
        ],
      ),
      body: BlocBuilder<AuthBloc, AuthState>(
        builder: (context, state) {
          if (state is! Authenticated) {
            return const Center(child: CircularProgressIndicator());
          }
          final user = state.user;
          final theme = Theme.of(context);
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 44,
                  backgroundColor: theme.colorScheme.primaryContainer,
                  child: Text(
                    _initials(user),
                    style: theme.textTheme.headlineMedium?.copyWith(
                      color: theme.colorScheme.onPrimaryContainer,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  '${user.firstName} ${user.lastName}'.trim(),
                  style: theme.textTheme.titleLarge,
                ),
                Text(
                  _roleLabel(user.role),
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 24),
                _InfoCard(
                  icon: Icons.contact_mail_outlined,
                  title: 'Coordonnées',
                  lines: [
                    user.email,
                    if (user.studentId != null && user.studentId!.isNotEmpty)
                      'Matricule : ${user.studentId}',
                  ],
                ),
                const _InfoCard(
                  icon: Icons.school_outlined,
                  title: 'Établissement',
                  lines: ['Établissement de l\'utilisateur'],
                ),
                const SizedBox(height: 8),
                ListTile(
                  leading: const Icon(Icons.help_outline),
                  title: const Text('Guide & assistance Evalio'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/help'),
                ),
                ListTile(
                  leading: const Icon(Icons.history),
                  title: const Text('Historique fichiers et versions'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/history'),
                ),
                const Divider(),
                ListTile(
                  leading: Icon(Icons.logout, color: theme.colorScheme.error),
                  title: Text(
                    'Se déconnecter',
                    style: TextStyle(color: theme.colorScheme.error),
                  ),
                  onTap: () =>
                      context.read<AuthBloc>().add(const AuthLoggedOut()),
                ),
                const SizedBox(height: 24),
                Text(
                  'Évalio v0.1 · Session sécurisée',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          );
        },
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: 2,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.school_outlined),
            label: 'Cours',
          ),
          NavigationDestination(
            icon: Icon(Icons.report_outlined),
            label: 'Réclamations',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            label: 'Profil',
          ),
        ],
        onDestinationSelected: (index) {
          if (index == 0) context.go('/courses');
          if (index == 1) context.go('/appeals');
        },
      ),
    );
  }

  static String _initials(User user) {
    final a = user.firstName.isNotEmpty ? user.firstName[0] : '?';
    final b = user.lastName.isNotEmpty ? user.lastName[0] : '';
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

class _InfoCard extends StatelessWidget {
  const _InfoCard({
    required this.icon,
    required this.title,
    required this.lines,
  });

  final IconData icon;
  final String title;
  final List<String> lines;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: ListTile(
        leading: Icon(icon, color: theme.colorScheme.primary),
        title: Text(title, style: theme.textTheme.titleMedium),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [for (final line in lines) Text(line)],
        ),
      ),
    );
  }
}
