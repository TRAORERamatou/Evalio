import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../../../../core/storage/secure_storage.dart';
import '../models/user_dto.dart';

/// Source de données locale : tokens (stockage sécurisé) + utilisateur caché
/// (SharedPreferences, optionnel).
class AuthLocalDataSource {
  final SecureStorage _secureStorage;
  static const _userKey = 'cached_user';

  AuthLocalDataSource(this._secureStorage);

  Future<void> saveTokens(String accessToken, String refreshToken) async {
    await _secureStorage.writeAccessToken(accessToken);
    await _secureStorage.writeRefreshToken(refreshToken);
  }

  Future<String?> readAccessToken() => _secureStorage.readAccessToken();

  Future<String?> readRefreshToken() => _secureStorage.readRefreshToken();

  Future<void> clearTokens() => _secureStorage.clearAll();

  Future<void> saveUser(UserDto user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userKey, jsonEncode(user.toJson()));
  }

  Future<UserDto?> readUser() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_userKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      return UserDto.fromJson(
        Map<String, dynamic>.from(jsonDecode(raw) as Map),
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> clearUser() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_userKey);
  }

  Future<void> clearAll() async {
    await clearTokens();
    await clearUser();
  }
}
