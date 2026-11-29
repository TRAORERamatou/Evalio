import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_theme.dart';

/// Badge signalant un champ de profil non renseigné.
class MissingBadge extends StatelessWidget {
  const MissingBadge({super.key, this.label = 'À compléter'});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: AppColors.warningContainer,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: AppTheme.fieldLabelStyle.copyWith(
          fontSize: 10,
          color: AppColors.warning,
        ),
      ),
    );
  }
}
