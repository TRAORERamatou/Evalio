import 'package:flutter/material.dart';

/// Logo Evalio historique (utilisé partout, clair comme sombre).
///
/// Une variante à contraste pour le dark mode sera générée séparément.
class BrandLogo extends StatelessWidget {
  const BrandLogo({super.key, this.height = 34});

  final double height;

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      'assets/images/evalio-logo.png',
      height: height,
      fit: BoxFit.contain,
    );
  }
}
