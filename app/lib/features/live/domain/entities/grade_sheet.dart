import 'package:equatable/equatable.dart';

/// Relevé de notes publié (ST-21, FR-SHT-04).
///
/// L'endpoint `GET /grade-sheets/:id` est au backlog
/// (`docs/16-inventaire-ecarts.md`) : les données ci-dessous servent uniquement
/// de démonstration injectable, sans appel réseau.
class GradeSheetEntry extends Equatable {
  const GradeSheetEntry({
    required this.rank,
    required this.name,
    required this.average,
    required this.mention,
    this.isYou = false,
  });

  final int rank;
  final String name;
  final double average;
  final String mention;
  final bool isYou;

  @override
  List<Object?> get props => [rank, name, average, mention, isYou];
}

/// Relevé complet d'une classe, affiché sous forme de tableau.
class GradeSheet extends Equatable {
  const GradeSheet({
    required this.id,
    required this.title,
    required this.entries,
    this.attendance = 16,
    this.participation = 16,
    this.test1 = 14,
    this.test2 = 15,
  });

  final String id;
  final String title;
  final List<GradeSheetEntry> entries;
  final double attendance;
  final double participation;
  final double test1;
  final double test2;

  /// Jeu de démonstration fidèle au wireframe ST-21.
  static GradeSheet demo({required String id}) => GradeSheet(
        id: id,
        title: 'Développement mobile v2',
        entries: const <GradeSheetEntry>[
          GradeSheetEntry(
              rank: 1, name: 'Bance F.', average: 16.4, mention: 'A-'),
          GradeSheetEntry(
            rank: 2,
            name: 'Sawadogo A.',
            average: 15,
            mention: 'B+',
            isYou: true,
          ),
          GradeSheetEntry(
              rank: 3, name: 'Koné I.', average: 13.2, mention: 'B-'),
          GradeSheetEntry(
            rank: 4,
            name: 'Ouédraogo E.',
            average: 9.5,
            mention: 'F',
          ),
        ],
      );

  @override
  List<Object?> get props => [
        id,
        title,
        entries,
        attendance,
        participation,
        test1,
        test2,
      ];
}
