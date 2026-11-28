/// DTO des tokens renvoyés par les endpoints d'authentification.
class AuthTokensDto {
  final String accessToken;
  final String refreshToken;

  const AuthTokensDto({
    required this.accessToken,
    required this.refreshToken,
  });

  factory AuthTokensDto.fromJson(Map<String, dynamic> json) {
    // Supporte plusieurs formes de réponse (data imbriqué ou plat).
    final source = (json['data'] is Map) ? (json['data'] as Map) : json;
    return AuthTokensDto(
      accessToken: (source['accessToken'] ??
              source['access_token'] ??
              source['token'] ??
              '')
          .toString(),
      refreshToken:
          (source['refreshToken'] ?? source['refresh_token'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'accessToken': accessToken,
        'refreshToken': refreshToken,
      };
}
