import 'dart:async';

import 'package:bloc_concurrency/bloc_concurrency.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/storage/secure_storage.dart';
import '../../data/datasources/live_socket_data_source.dart';
import '../../data/models/live_session_dto.dart';
import '../../domain/entities/live_session.dart';
import '../../domain/repositories/live_repository.dart';
import 'live_event.dart';
import 'live_state.dart';

/// BLoC gérant le cycle de vie d'une session live côté étudiant (ST-17 à ST-20).
class LiveBloc extends Bloc<LiveEvent, LiveState> {
  LiveBloc({
    required LiveRepository repository,
    required LiveSocketDataSource socket,
    required SecureStorage storage,
  })  : _repository = repository,
        _socket = socket,
        _storage = storage,
        super(const LiveInitial()) {
    on<LiveJoinRequested>(_onJoinRequested, transformer: sequential());
    on<LiveAnswerSubmitted>(_onAnswerSubmitted, transformer: droppable());
    on<LiveSessionStateReceived>(_onSessionStateReceived);
    on<LiveQuestionOpened>(_onQuestionOpened);
    on<LiveQuestionClosed>(_onQuestionClosed);
    on<LiveLeaderboardUpdated>(_onLeaderboardUpdated);
    on<LiveErrorReceived>(_onErrorReceived);
    on<LiveDisconnected>(_onDisconnected);
  }

  final LiveRepository _repository;
  final LiveSocketDataSource _socket;
  final SecureStorage _storage;

  final List<StreamSubscription<dynamic>> _subscriptions = [];
  LiveSessionInfo? _currentSession;
  LiveQuestion? _currentQuestion;
  int? _selectedIndex;

  Future<void> _onJoinRequested(
    LiveJoinRequested event,
    Emitter<LiveState> emit,
  ) async {
    emit(const LiveJoining());
    try {
      final session = await _repository.joinSession(event.pin.trim());
      _currentSession = session;
      _currentQuestion = null;
      _selectedIndex = null;

      final token = await _storage.readAccessToken() ?? '';
      _subscribeToSocket(session);
      _socket.connect(token: token, sessionId: session.id);

      emit(LiveWaiting(session));
    } on ApiException catch (e) {
      emit(LiveError(e.failure));
    } catch (e) {
      emit(LiveError(ServerFailure(message: e.toString())));
    }
  }

  void _subscribeToSocket(LiveSessionInfo session) {
    _cancelSubscriptions();
    _subscriptions.addAll([
      _socket.sessionState.listen((payload) {
        add(LiveSessionStateReceived(payload));
      }),
      _socket.questionOpen.listen((payload) {
        final question = LiveSessionDto.questionFromJson(
          payload,
          totalPlayers: _currentSession?.participantCount ?? 0,
        );
        add(LiveQuestionOpened(question));
      }),
      _socket.questionClosed.listen((payload) {
        final question = _currentQuestion;
        if (question == null) return;
        final review = LiveSessionDto.reviewFromJson(
          payload,
          question: question,
          selectedIndex: _selectedIndex,
          totalPlayers: _currentSession?.participantCount ?? 0,
        );
        add(LiveQuestionClosed(review));
      }),
      _socket.leaderboardUpdate.listen((payload) {
        final leaderboard = LiveSessionDto.leaderboardFromJson(payload);
        add(LiveLeaderboardUpdated(leaderboard));
      }),
      _socket.errorEvents.listen((payload) {
        final msg =
            (payload['message'] ?? 'Erreur de session en direct').toString();
        add(LiveErrorReceived(msg));
      }),
    ]);
  }

  Future<void> _onAnswerSubmitted(
    LiveAnswerSubmitted event,
    Emitter<LiveState> emit,
  ) async {
    final current = state;
    if (current is! LiveQuestionActive || current.submitted) return;

    _selectedIndex = event.optionIndex;
    emit(current.copyWith(
      selectedIndex: event.optionIndex,
      isSubmitting: true,
    ));

    try {
      await _socket.submitAnswer(
        sessionId: current.session.id,
        questionId: current.question.id,
        selectedOptionIds: <String>[
          current.question.optionIdAt(event.optionIndex),
        ],
      );
      emit(current.copyWith(
        selectedIndex: event.optionIndex,
        isSubmitting: false,
        submitted: true,
      ));
    } catch (e) {
      emit(LiveError(ServerFailure(message: e.toString())));
    }
  }

  void _onSessionStateReceived(
    LiveSessionStateReceived event,
    Emitter<LiveState> emit,
  ) {
    final session = _currentSession;
    if (session == null) return;

    final status = (event.payload['status'] ?? session.status).toString();
    final participants =
        event.payload['participantsCount'] ?? event.payload['participantCount'];
    final updated = LiveSessionInfo(
      id: session.id,
      quizId: session.quizId,
      status: status,
      pin: session.pin,
      participantCount:
          participants is num ? participants.toInt() : session.participantCount,
    );
    _currentSession = updated;

    if (state is LiveWaiting) {
      emit(LiveWaiting(updated));
    } else if (state is LiveLeaderboardState && status == 'ended') {
      final current = state as LiveLeaderboardState;
      emit(LiveLeaderboardState(
        session: updated,
        leaderboard: current.leaderboard,
        ended: true,
      ));
    }
  }

  void _onQuestionOpened(
    LiveQuestionOpened event,
    Emitter<LiveState> emit,
  ) {
    final session = _currentSession;
    if (session == null) return;
    _currentQuestion = event.question;
    _selectedIndex = null;
    emit(LiveQuestionActive(session: session, question: event.question));
  }

  void _onQuestionClosed(
    LiveQuestionClosed event,
    Emitter<LiveState> emit,
  ) {
    final session = _currentSession;
    if (session == null) return;
    emit(LiveQuestionResult(session: session, review: event.review));
  }

  void _onLeaderboardUpdated(
    LiveLeaderboardUpdated event,
    Emitter<LiveState> emit,
  ) {
    final session = _currentSession;
    if (session == null) return;
    emit(LiveLeaderboardState(
      session: session,
      leaderboard: event.leaderboard,
      ended: session.status == 'ended',
    ));
  }

  void _onErrorReceived(
    LiveErrorReceived event,
    Emitter<LiveState> emit,
  ) {
    emit(LiveError(ServerFailure(message: event.message)));
  }

  Future<void> _onDisconnected(
    LiveDisconnected event,
    Emitter<LiveState> emit,
  ) async {
    await _cancelSubscriptions();
    _socket.disconnect();
    _currentSession = null;
    _currentQuestion = null;
    _selectedIndex = null;
    emit(const LiveInitial());
  }

  Future<void> _cancelSubscriptions() async {
    for (final sub in _subscriptions) {
      await sub.cancel();
    }
    _subscriptions.clear();
  }

  @override
  Future<void> close() async {
    await _cancelSubscriptions();
    await _socket.dispose();
    return super.close();
  }
}
