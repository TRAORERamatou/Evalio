import 'package:equatable/equatable.dart';

/// Événements du [CourseListBloc].
abstract class CourseListEvent extends Equatable {
  const CourseListEvent();

  @override
  List<Object?> get props => [];
}

/// Demande de chargement (avec recherche optionnelle).
class CourseListRequested extends CourseListEvent {
  final String? search;
  const CourseListRequested({this.search});

  @override
  List<Object?> get props => [search];
}

/// Page suivante (pagination).
class CourseListNextPage extends CourseListEvent {
  const CourseListNextPage();
}

/// Rafraîchissement (pull-to-refresh).
class CourseListRefresh extends CourseListEvent {
  const CourseListRefresh();
}

// Alias courts pour compatibilité avec d'éventuels tests.
class Requested extends CourseListRequested {
  const Requested({super.search});
}

class NextPage extends CourseListNextPage {
  const NextPage();
}

class Refresh extends CourseListRefresh {
  const Refresh();
}
