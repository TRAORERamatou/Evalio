import 'dart:convert';

import 'package:flutter/foundation.dart' show ValueNotifier;
import 'package:shared_preferences/shared_preferences.dart';

import '../../domain/entities/profile_details.dart';

/// Stockage local des informations étendues du profil étudiant.
///
/// Aucune API de mise à jour n'existe côté serveur : la sauvegarde est purement
/// locale. [preferences] est injectable pour les tests ; en production on
/// utilise l'instance native de SharedPreferences.
class ProfileLocalDataSource {
  ProfileLocalDataSource({SharedPreferences? preferences})
      : _injected = preferences;

  final SharedPreferences? _injected;

  static const String storageKey = 'student_profile_details_v1';

  /// Incrémenté après chaque sauvegarde pour rafraîchir les écrans ouverts
  /// (retour depuis `/profile/edit` sans reconstruction du widget).
  static final ValueNotifier<int> revision = ValueNotifier<int>(0);

  Future<SharedPreferences> get _preferences async =>
      _injected ?? await SharedPreferences.getInstance();

  Future<ProfileDetails?> read() async {
    final raw = (await _preferences).getString(storageKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      return ProfileDetails.fromJson(
        Map<String, dynamic>.from(jsonDecode(raw) as Map),
      );
    } catch (_) {
      // Données locales corrompues : on retombe sur le profil de la session.
      return null;
    }
  }

  Future<void> save(ProfileDetails details) async {
    await (await _preferences)
        .setString(storageKey, jsonEncode(details.toJson()));
    revision.value++;
  }
}
