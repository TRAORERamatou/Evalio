/// Chemins à câbler dans `app_router.dart` (branche Profil).
///
/// Ces constantes évitent les chaînes dupliquées entre les écrans et le router.
abstract final class SettingsRoutes {
  static const String settings = '/settings';
  static const String preferences = '/settings/preferences';

  /// L'historique possède déjà une route dans le router actuel.
  static const String history = '/history';

  static const String about = '/settings/about';
  static const String terms = '/settings/terms';
  static const String privacy = '/settings/privacy';
  static const String deleteAccount = '/settings/delete-account';
}
