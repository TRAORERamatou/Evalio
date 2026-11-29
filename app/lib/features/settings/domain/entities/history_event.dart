import 'package:equatable/equatable.dart';
import 'package:flutter/material.dart' show Icons, IconData;

/// Catégorie d'un événement de l'historique (filtres de l'écran).
enum HistoryCategory {
  all('Tous', Icons.list_alt),
  access('Connexions', Icons.login),
  submission('Devoirs', Icons.assignment_turned_in_outlined),
  grade('Notes', Icons.grade_outlined),
  appeal('Réclamations', Icons.flag_outlined);

  const HistoryCategory(this.label, this.icon);

  final String label;
  final IconData icon;
}

/// Événement d'accès ou de révision affiché dans l'historique.
///
/// Les événements fournis par défaut sont des exemples : aucun endpoint
/// serveur n'expose encore l'historique réel de l'étudiant.
class HistoryEvent extends Equatable {
  const HistoryEvent({
    required this.id,
    required this.title,
    required this.detail,
    required this.dateLabel,
    required this.category,
  });

  final String id;
  final String title;
  final String detail;
  final String dateLabel;
  final HistoryCategory category;

  /// Jeu de démonstration utilisé quand aucun événement n'est injecté.
  static const List<HistoryEvent> demo = [
    HistoryEvent(
      id: 'h1',
      title: 'Connexion réussie',
      detail: 'Accès à Evalio depuis un appareil mobile',
      dateLabel: '28 nov. 2026 · 08:12',
      category: HistoryCategory.access,
    ),
    HistoryEvent(
      id: 'h2',
      title: 'Devoir remis',
      detail: 'Algèbre linéaire — Interrogation 2',
      dateLabel: '25 nov. 2026 · 14:40',
      category: HistoryCategory.submission,
    ),
    HistoryEvent(
      id: 'h3',
      title: 'Note publiée',
      detail: 'Structures de données — 16/20',
      dateLabel: '24 nov. 2026 · 10:05',
      category: HistoryCategory.grade,
    ),
    HistoryEvent(
      id: 'h4',
      title: 'Réclamation déposée',
      detail: 'Demande de révision — Interrogation 2',
      dateLabel: '20 nov. 2026 · 16:20',
      category: HistoryCategory.appeal,
    ),
    HistoryEvent(
      id: 'h5',
      title: 'Devoir remis',
      detail: 'Réseaux informatiques — TP 4',
      dateLabel: '18 nov. 2026 · 09:30',
      category: HistoryCategory.submission,
    ),
  ];

  @override
  List<Object?> get props => [id, title, detail, dateLabel, category];
}
