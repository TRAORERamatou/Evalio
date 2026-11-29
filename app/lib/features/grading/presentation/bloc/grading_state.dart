import 'package:equatable/equatable.dart';

import '../../domain/entities/grading_item.dart';

sealed class GradingState extends Equatable {
  const GradingState();

  @override
  List<Object?> get props => [];
}

class GradingInitial extends GradingState {
  const GradingInitial();
}

class GradingLoading extends GradingState {
  const GradingLoading();
}

class GradingEmpty extends GradingState {
  const GradingEmpty();
}

class GradingError extends GradingState {
  final String message;
  const GradingError(this.message);

  @override
  List<Object?> get props => [message];
}

class GradingLoaded extends GradingState {
  final String quizId;
  final List<GradingAnswerItem> items;
  final int currentIndex;
  final bool isSaving;
  final bool isDeliberated;
  final bool isReleased;
  final List<GradeRevision> revisions;
  final String? actionMessage;
  final String? actionError;

  const GradingLoaded({
    required this.quizId,
    required this.items,
    this.currentIndex = 0,
    this.isSaving = false,
    this.isDeliberated = false,
    this.isReleased = false,
    this.revisions = const [],
    this.actionMessage,
    this.actionError,
  });

  GradingAnswerItem get currentItem => items[currentIndex];
  int get ungradedCount => items.where((item) => !item.isGraded).length;

  GradingLoaded copyWith({
    List<GradingAnswerItem>? items,
    int? currentIndex,
    bool? isSaving,
    bool? isDeliberated,
    bool? isReleased,
    List<GradeRevision>? revisions,
    String? actionMessage,
    String? actionError,
    bool clearFeedback = false,
  }) {
    return GradingLoaded(
      quizId: quizId,
      items: items ?? this.items,
      currentIndex: currentIndex ?? this.currentIndex,
      isSaving: isSaving ?? this.isSaving,
      isDeliberated: isDeliberated ?? this.isDeliberated,
      isReleased: isReleased ?? this.isReleased,
      revisions: revisions ?? this.revisions,
      actionMessage:
          clearFeedback ? null : (actionMessage ?? this.actionMessage),
      actionError: clearFeedback ? null : (actionError ?? this.actionError),
    );
  }

  @override
  List<Object?> get props => [
        quizId,
        items,
        currentIndex,
        isSaving,
        isDeliberated,
        isReleased,
        revisions,
        actionMessage,
        actionError,
      ];
}
