import 'dart:async';

import 'package:bloc_test/bloc_test.dart';
import 'package:evalio/core/error/failure.dart';
import 'package:evalio/core/network/dio_client.dart';
import 'package:evalio/core/storage/secure_storage.dart';
import 'package:evalio/features/live/data/datasources/live_socket_data_source.dart';
import 'package:evalio/features/live/domain/entities/live_session.dart';
import 'package:evalio/features/live/domain/repositories/live_repository.dart';
import 'package:evalio/features/live/presentation/bloc/live_bloc.dart';
import 'package:evalio/features/live/presentation/bloc/live_event.dart';
import 'package:evalio/features/live/presentation/bloc/live_state.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockLiveRepository extends Mock implements LiveRepository {}

class _MockLiveSocketDataSource extends Mock implements LiveSocketDataSource {}

class _MockSecureStorage extends Mock implements SecureStorage {}

void main() {
  late _MockLiveRepository repository;
  late _MockLiveSocketDataSource socket;
  late _MockSecureStorage storage;

  late StreamController<Map<String, dynamic>> sessionStateCtrl;
  late StreamController<Map<String, dynamic>> questionOpenCtrl;
  late StreamController<Map<String, dynamic>> questionClosedCtrl;
  late StreamController<Map<String, dynamic>> leaderboardCtrl;
  late StreamController<Map<String, dynamic>> errorCtrl;

  const session = LiveSessionInfo(
    id: 'sess-1',
    quizId: 'quiz-1',
    status: 'waiting',
    pin: '482917',
    participantCount: 12,
  );

  const question = LiveQuestion(
    id: 'q-1',
    statement: 'Que signifie DI ?',
    options: ['Injection de dépendances', 'Interface', 'Entrée', 'Index'],
    optionIds: ['o-1', 'o-2', 'o-3', 'o-4'],
    secondsRemaining: 15,
    answeredCount: 0,
    totalPlayers: 12,
  );

  setUp(() {
    repository = _MockLiveRepository();
    socket = _MockLiveSocketDataSource();
    storage = _MockSecureStorage();

    sessionStateCtrl = StreamController<Map<String, dynamic>>.broadcast();
    questionOpenCtrl = StreamController<Map<String, dynamic>>.broadcast();
    questionClosedCtrl = StreamController<Map<String, dynamic>>.broadcast();
    leaderboardCtrl = StreamController<Map<String, dynamic>>.broadcast();
    errorCtrl = StreamController<Map<String, dynamic>>.broadcast();

    when(() => socket.sessionState).thenAnswer((_) => sessionStateCtrl.stream);
    when(() => socket.questionOpen).thenAnswer((_) => questionOpenCtrl.stream);
    when(() => socket.questionClosed)
        .thenAnswer((_) => questionClosedCtrl.stream);
    when(() => socket.leaderboardUpdate)
        .thenAnswer((_) => leaderboardCtrl.stream);
    when(() => socket.errorEvents).thenAnswer((_) => errorCtrl.stream);
    when(() => socket.connect(
          token: any(named: 'token'),
          sessionId: any(named: 'sessionId'),
        )).thenReturn(null);
    when(() => socket.disconnect()).thenReturn(null);
    when(() => socket.dispose()).thenAnswer((_) async {});
    when(() => storage.readAccessToken()).thenAnswer((_) async => 'jwt-token');
  });

  tearDown(() async {
    await sessionStateCtrl.close();
    await questionOpenCtrl.close();
    await questionClosedCtrl.close();
    await leaderboardCtrl.close();
    await errorCtrl.close();
  });

  LiveBloc buildBloc() => LiveBloc(
        repository: repository,
        socket: socket,
        storage: storage,
      );

  group('LiveBloc', () {
    blocTest<LiveBloc, LiveState>(
      'rejoint une session puis connecte le socket (LiveJoining -> LiveWaiting)',
      build: () {
        when(() => repository.joinSession('482917'))
            .thenAnswer((_) async => session);
        return buildBloc();
      },
      act: (bloc) => bloc.add(const LiveJoinRequested('482917')),
      expect: () => const [
        LiveJoining(),
        LiveWaiting(session),
      ],
      verify: (_) {
        verify(() => repository.joinSession('482917')).called(1);
        verify(() => socket.connect(token: 'jwt-token', sessionId: 'sess-1'))
            .called(1);
      },
    );

    blocTest<LiveBloc, LiveState>(
      'émet LiveError quand joinSession échoue avec NotFoundFailure',
      build: () {
        when(() => repository.joinSession('000000')).thenThrow(
            ApiException(const NotFoundFailure(message: 'Introuvable')));
        return buildBloc();
      },
      act: (bloc) => bloc.add(const LiveJoinRequested('000000')),
      expect: () => const [
        LiveJoining(),
        LiveError(NotFoundFailure(message: 'Introuvable')),
      ],
    );

    blocTest<LiveBloc, LiveState>(
      'gère question:open, soumission de réponse, question:closed et leaderboard',
      build: () {
        when(() => repository.joinSession('482917'))
            .thenAnswer((_) async => session);
        when(() => socket.submitAnswer(
              sessionId: 'sess-1',
              questionId: 'q-1',
              selectedOptionIds: ['o-1'],
            )).thenAnswer((_) async {});
        return buildBloc();
      },
      act: (bloc) async {
        bloc.add(const LiveJoinRequested('482917'));
        await Future<void>.delayed(Duration.zero);

        questionOpenCtrl.add(<String, dynamic>{
          'id': 'q-1',
          'text': 'Que signifie DI ?',
          'options': [
            {'id': 'o-1', 'text': 'Injection de dépendances'},
            {'id': 'o-2', 'text': 'Interface'},
            {'id': 'o-3', 'text': 'Entrée'},
            {'id': 'o-4', 'text': 'Index'},
          ],
          'durationSeconds': 15,
          'answeredCount': 0,
          'totalPlayers': 12,
        });
        await Future<void>.delayed(Duration.zero);

        bloc.add(const LiveAnswerSubmitted(0));
        await Future<void>.delayed(Duration.zero);

        questionClosedCtrl.add(<String, dynamic>{
          'correctOptionIds': ['o-1'],
          'distribution': {'o-1': 7, 'o-2': 1, 'o-3': 1, 'o-4': 1},
          'pointsEarned': 800,
          'rank': 2,
          'totalPlayers': 12,
          'totalScore': 1600,
        });
        await Future<void>.delayed(Duration.zero);

        leaderboardCtrl.add(<String, dynamic>{
          'ranking': [
            {'rank': 1, 'name': 'Fatoumata B.', 'score': 2000},
            {'rank': 2, 'name': 'Vous', 'score': 1600, 'isYou': true},
          ],
        });
      },
      expect: () => [
        const LiveJoining(),
        const LiveWaiting(session),
        const LiveQuestionActive(session: session, question: question),
        const LiveQuestionActive(
          session: session,
          question: question,
          selectedIndex: 0,
          isSubmitting: true,
        ),
        const LiveQuestionActive(
          session: session,
          question: question,
          selectedIndex: 0,
          isSubmitting: false,
          submitted: true,
        ),
        const LiveQuestionResult(
          session: session,
          review: LiveReviewData(
            question: question,
            correctIndex: 0,
            distribution: [70, 10, 10, 10],
            pointsEarned: 800,
            selectedIndex: 0,
            rank: 2,
            totalPlayers: 12,
            totalScore: 1600,
          ),
        ),
        const LiveLeaderboardState(
          session: session,
          leaderboard: LiveLeaderboardData(
            entries: [
              LiveLeaderboardEntry(rank: 1, name: 'Fatoumata B.', score: 2000),
              LiveLeaderboardEntry(
                rank: 2,
                name: 'Vous',
                score: 1600,
                isYou: true,
              ),
            ],
            yourRank: 2,
            yourScore: 1600,
          ),
        ),
      ],
    );

    blocTest<LiveBloc, LiveState>(
      'émet LiveError sur réception d’un événement socket error',
      build: () {
        when(() => repository.joinSession('482917'))
            .thenAnswer((_) async => session);
        return buildBloc();
      },
      act: (bloc) async {
        bloc.add(const LiveJoinRequested('482917'));
        await Future<void>.delayed(Duration.zero);
        errorCtrl.add({'code': 'FORBIDDEN', 'message': 'Non autorisé'});
      },
      expect: () => const [
        LiveJoining(),
        LiveWaiting(session),
        LiveError(ServerFailure(message: 'Non autorisé')),
      ],
    );
  });
}
