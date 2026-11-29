import 'package:flutter/material.dart';

/// Logo Evalio adapté au thème (version noire en clair, blanche en sombre).
class BrandLogo extends StatelessWidget {
  const BrandLogo({super.key, this.height = 34});

  final double height;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Image.asset(
      dark
          ? 'assets/images/evalio-logo-dark.png'
          : 'assets/images/evalio-logo.png',
      height: height,
      fit: BoxFit.contain,
    );
  }
}
