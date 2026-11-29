import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/widgets/brand_logo.dart';
import '../../../../core/widgets/top_bar_actions.dart';

/// Barre supérieure commune aux écrans ST-17 à ST-21 : logo à gauche,
/// notifications et profil à droite (identique à ST-12/13/14).
class LiveAppBar extends StatelessWidget implements PreferredSizeWidget {
  const LiveAppBar({super.key});

  @override
  Size get preferredSize => const Size.fromHeight(72);

  @override
  Widget build(BuildContext context) => AppBar(
        automaticallyImplyLeading: false,
        toolbarHeight: 72,
        title: const BrandLogo(height: 32),
        actions: const [TopBarActions()],
      );
}

/// Bouton circulaire de retour présent sur les frames ST-12 à ST-21.
class LiveBackButton extends StatelessWidget {
  const LiveBackButton({super.key, this.onTap});

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: () {
          final handler = onTap;
          if (handler != null) {
            handler();
            return;
          }
          final navigator = Navigator.of(context);
          if (navigator.canPop()) {
            navigator.pop();
            return;
          }
          context.go('/courses');
        },
        borderRadius: BorderRadius.circular(999),
        child: CircleAvatar(
          radius: 22,
          backgroundColor: scheme.surface,
          child: Icon(Icons.arrow_back, color: scheme.onSurface, size: 20),
        ),
      ),
    );
  }
}

/// Pastille de statut des écrans live (EN DIRECT / CLÔTURÉE / TERMINÉ).
class LiveStatusPill extends StatelessWidget {
  const LiveStatusPill({
    super.key,
    required this.label,
    this.dot = false,
    this.dotColor,
  });

  final String label;
  final bool dot;
  final Color? dotColor;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(AppTheme.radiusButton),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (dot) ...[
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: dotColor ?? scheme.primary,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 7),
          ],
          Text(
            label,
            style: AppTheme.subtitleStyle.copyWith(
              color: scheme.onSurface,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

/// En-tête titre + sous-titre aligné à droite du bouton de retour.
class LiveHeader extends StatelessWidget {
  const LiveHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.onBack,
    this.trailing,
  });

  final String title;
  final String? subtitle;
  final VoidCallback? onBack;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        LiveBackButton(onTap: onBack),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: AppTheme.titleStyle.copyWith(
                  fontSize: 20,
                  color: scheme.onSurface,
                ),
              ),
              if (subtitle != null)
                Text(
                  subtitle!,
                  style: AppTheme.subtitleStyle.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
            ],
          ),
        ),
        if (trailing != null) trailing!,
      ],
    );
  }
}
