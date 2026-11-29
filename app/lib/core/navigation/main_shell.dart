import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Shell principal de l'app Flutter (étudiants uniquement).
///
/// Les enseignants utilisent la PWA web ; aucune navigation enseignant ici.
class MainShell extends StatelessWidget {
  const MainShell({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.path;
    var index = 0;
    if (location.startsWith('/profile')) {
      index = 2;
    } else if (location.startsWith('/appeals')) {
      index = 1;
    }

    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Cours',
          ),
          NavigationDestination(
            icon: Icon(Icons.report_outlined),
            selectedIcon: Icon(Icons.report),
            label: 'Réclamations',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Profil',
          ),
        ],
        onDestinationSelected: (i) {
          if (i == 0) context.go('/courses');
          if (i == 1) context.go('/appeals');
          if (i == 2) context.go('/profile');
        },
      ),
    );
  }
}
