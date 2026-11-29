import 'dart:io';

import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

/// Avatar du profil étudiant, avec repli sur les initiales si l'image ne peut
/// pas être chargée (URL invalide, fichier supprimé ou réseau indisponible).
class ProfileAvatar extends StatelessWidget {
  const ProfileAvatar({
    super.key,
    required this.photoUrl,
    required this.initials,
    required this.backgroundColor,
    required this.foregroundColor,
    this.radius = 52,
  });

  /// URL http(s) ou chemin local saisi dans l'écran d'édition.
  final String photoUrl;
  final String initials;
  final Color backgroundColor;
  final Color foregroundColor;
  final double radius;

  static bool isRemote(String value) =>
      value.startsWith('http://') || value.startsWith('https://');

  @override
  Widget build(BuildContext context) {
    Widget fallback = Text(
      initials,
      style: AppTheme.titleStyle.copyWith(
        fontSize: radius * 0.65,
        color: foregroundColor,
      ),
    );
    final photo = photoUrl.trim();
    if (photo.isEmpty) {
      return CircleAvatar(
        radius: radius,
        backgroundColor: backgroundColor,
        child: fallback,
      );
    }

    final ImageProvider provider = isRemote(photo)
        ? NetworkImage(photo) as ImageProvider
        : FileImage(File(photo)) as ImageProvider;

    return CircleAvatar(
      radius: radius,
      backgroundColor: backgroundColor,
      child: ClipOval(
        child: Image(
          image: provider,
          fit: BoxFit.cover,
          width: radius * 2,
          height: radius * 2,
          errorBuilder: (_, __, ___) => Center(child: fallback),
        ),
      ),
    );
  }
}
