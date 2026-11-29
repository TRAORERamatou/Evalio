import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

/// Guard du bouton Retour natif, placé sur l'écran racine de chaque onglet.
///
/// Un `PopScope` posé au-dessus du shell ne fonctionne pas : chaque onglet a
/// son propre Navigator et intercepte le retour avant lui. Le guard doit donc
/// être le widget racine de la route de chaque branche.
///
/// - Onglet Cours (racine) : double appui sous 2 s pour quitter, sinon message.
/// - Autres onglets (racine) : un appui ramène au dashboard.
/// - Sur une sous-route, le Retour dépile normalement vers l'écran précédent.
class BackGuard extends StatefulWidget {
  const BackGuard({
    super.key,
    required this.child,
    required this.branchIndex,
  });

  final Widget child;
  final int branchIndex;

  @override
  State<BackGuard> createState() => _BackGuardState();
}

class _BackGuardState extends State<BackGuard> {
  DateTime? _lastBackAt;

  Future<void> _handleBack() async {
    if (widget.branchIndex != 0) {
      context.go('/courses');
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
    return PopScope<Object?>(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) _handleBack();
      },
      child: widget.child,
    );
  }
}
