import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

/// Shell principal de l'app Flutter (étudiants uniquement).
///
/// Chaque onglet possède sa propre pile : le bouton Retour revient à l'écran
/// précédent du même onglet. À la racine d'un onglet, un seul retour ramène
/// au dashboard ; un second retour dans les 2 secondes quitte l'application.
class MainShell extends StatefulWidget {
  const MainShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  DateTime? _lastBackAt;

  void _onDestinationSelected(int index) {
    widget.navigationShell.goBranch(
      index,
      initialLocation: index == widget.navigationShell.currentIndex,
    );
  }

  bool get _atBranchRoot {
    final path = GoRouterState.of(context).uri.path;
    final index = widget.navigationShell.currentIndex;
    return (index == 0 && path == '/courses') ||
        (index == 1 && path == '/appeals') ||
        (index == 2 && path == '/profile');
  }

  Future<void> _handleNativeBack() async {
    final index = widget.navigationShell.currentIndex;
    if (index != 0) {
      widget.navigationShell.goBranch(0);
      return;
    }
    final now = DateTime.now();
    final last = _lastBackAt;
    if (last != null && now.difference(last) < const Duration(seconds: 2)) {
      await SystemNavigator.pop();
      return;
    }
    _lastBackAt = now;
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Appuyez de nouveau pour quitter Evalio'),
        duration: Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final atRoot = _atBranchRoot;
    return PopScope<Object?>(
      canPop: !atRoot,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) _handleNativeBack();
      },
      child: Scaffold(
        body: widget.navigationShell,
        bottomNavigationBar: NavigationBar(
          selectedIndex: widget.navigationShell.currentIndex,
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
          onDestinationSelected: _onDestinationSelected,
        ),
      ),
    );
  }
}
