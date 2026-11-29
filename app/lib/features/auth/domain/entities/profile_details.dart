import 'package:equatable/equatable.dart';

import 'user.dart';

/// Informations du profil étudiant, au-delà du modèle [User] renvoyé par l'API.
///
/// L'API ne fournit pas (encore) d'endpoint de mise à jour de profil : les
/// champs étendus sont conservés localement. Les quatre champs présents dans
/// [User] servent de valeurs de départ et ne sont jamais écrasés par une
/// valeur locale vide.
class ProfileDetails extends Equatable {
  const ProfileDetails({
    this.firstName = '',
    this.lastName = '',
    this.email = '',
    this.studentId = '',
    this.school = '',
    this.promotion = '',
    this.studyYear = '',
    this.phone = '',
    this.photoUrl = '',
  });

  final String firstName;
  final String lastName;
  final String email;
  final String studentId;
  final String school;
  final String promotion;
  final String studyYear;
  final String phone;

  /// URL (http/https) ou chemin local de la photo de profil.
  ///
  /// Aucun `image_picker` n'est utilisé : l'utilisateur saisit lui-même une
  /// URL ou un chemin, stocké avec le reste du profil sur l'appareil.
  final String photoUrl;

  /// Libellés affichés dans les formulaires, dans l'ordre de saisie.
  List<MapEntry<String, String>> get fields => [
        MapEntry('Prénom', firstName),
        MapEntry('Nom', lastName),
        MapEntry('E-mail', email),
        MapEntry('Matricule', studentId),
        MapEntry('Établissement', school),
        MapEntry('Promotion', promotion),
        MapEntry('Année d\'études', studyYear),
        MapEntry('Téléphone', phone),
      ];

  /// Libellés des champs encore vides.
  List<String> get missingFields => fields
      .where((field) => field.value.trim().isEmpty)
      .map((field) => field.key)
      .toList();

  bool get isComplete => missingFields.isEmpty;

  /// Formulation commune aux deux écrans (« 1 information… » / « N informations… »).
  String get missingSummary {
    final count = missingFields.length;
    if (count == 0) return 'Toutes les informations sont renseignées';
    if (count == 1) return '1 information manquante';
    return '$count informations manquantes';
  }

  factory ProfileDetails.fromUser(User user) => ProfileDetails(
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        studentId: user.studentId ?? '',
      );

  /// Complète les champs vides avec les données fiables de la session.
  ProfileDetails mergeFromUser(User user) => copyWith(
        firstName: firstName.trim().isEmpty ? user.firstName : firstName,
        lastName: lastName.trim().isEmpty ? user.lastName : lastName,
        email: email.trim().isEmpty ? user.email : email,
        studentId:
            studentId.trim().isEmpty ? (user.studentId ?? '') : studentId,
      );

  ProfileDetails copyWith({
    String? firstName,
    String? lastName,
    String? email,
    String? studentId,
    String? school,
    String? promotion,
    String? studyYear,
    String? phone,
    String? photoUrl,
  }) =>
      ProfileDetails(
        firstName: firstName ?? this.firstName,
        lastName: lastName ?? this.lastName,
        email: email ?? this.email,
        studentId: studentId ?? this.studentId,
        school: school ?? this.school,
        promotion: promotion ?? this.promotion,
        studyYear: studyYear ?? this.studyYear,
        phone: phone ?? this.phone,
        photoUrl: photoUrl ?? this.photoUrl,
      );

  Map<String, dynamic> toJson() => {
        'firstName': firstName,
        'lastName': lastName,
        'email': email,
        'studentId': studentId,
        'school': school,
        'promotion': promotion,
        'studyYear': studyYear,
        'phone': phone,
        'photoUrl': photoUrl,
      };

  factory ProfileDetails.fromJson(Map<String, dynamic> json) => ProfileDetails(
        firstName: json['firstName'] as String? ?? '',
        lastName: json['lastName'] as String? ?? '',
        email: json['email'] as String? ?? '',
        studentId: json['studentId'] as String? ?? '',
        school: json['school'] as String? ?? '',
        promotion: json['promotion'] as String? ?? '',
        studyYear: json['studyYear'] as String? ?? '',
        phone: json['phone'] as String? ?? '',
        photoUrl: json['photoUrl'] as String? ?? '',
      );

  @override
  List<Object?> get props => [
        firstName,
        lastName,
        email,
        studentId,
        school,
        promotion,
        studyYear,
        phone,
        photoUrl,
      ];
}
