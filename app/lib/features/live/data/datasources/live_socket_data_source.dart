import 'dart:async';

import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../../../core/config.dart';

/// Client Socket.IO pour le namespace `/live` (contrat §5).
class LiveSocketDataSource {
  io.Socket? _socket;

  final _sessionStateController =
      StreamController<Map<String, dynamic>>.broadcast();
  final _questionOpenController =
      StreamController<Map<String, dynamic>>.broadcast();
  final _questionClosedController =
      StreamController<Map<String, dynamic>>.broadcast();
  final _leaderboardController =
      StreamController<Map<String, dynamic>>.broadcast();
  final _errorController = StreamController<Map<String, dynamic>>.broadcast();

  Stream<Map<String, dynamic>> get sessionState =>
      _sessionStateController.stream;
  Stream<Map<String, dynamic>> get questionOpen =>
      _questionOpenController.stream;
  Stream<Map<String, dynamic>> get questionClosed =>
      _questionClosedController.stream;
  Stream<Map<String, dynamic>> get leaderboardUpdate =>
      _leaderboardController.stream;
  Stream<Map<String, dynamic>> get errorEvents => _errorController.stream;

  /// Calcule l'URL du namespace `/live` à partir de [apiUrl] (sans `/api/v1`).
  static String liveNamespaceUrl([String baseApiUrl = apiUrl]) {
    final uri = Uri.parse(baseApiUrl);
    final origin = uri.hasPort
        ? '${uri.scheme}://${uri.host}:${uri.port}'
        : '${uri.scheme}://${uri.host}';
    return '$origin/live';
  }

  Map<String, dynamic> _asMap(dynamic data) {
    if (data is Map<String, dynamic>) return data;
    if (data is Map) return Map<String, dynamic>.from(data);
    return <String, dynamic>{};
  }

  /// Ouvre la connexion Socket.IO sur `/live` avec le jeton d'accès Bearer
  /// puis émet `session:join`.
  void connect({
    required String token,
    required String sessionId,
  }) {
    disconnect();

    final socket = io.io(
      liveNamespaceUrl(),
      io.OptionBuilder()
          .setTransports(<String>['websocket'])
          .disableAutoConnect()
          .setAuth(<String, dynamic>{'token': token})
          .setExtraHeaders(<String, String>{
            'Authorization': 'Bearer $token',
          })
          .build(),
    );

    socket.onConnect((_) {
      socket.emit('session:join', <String, dynamic>{'sessionId': sessionId});
    });

    socket.on('session:state', (data) {
      if (!_sessionStateController.isClosed) {
        _sessionStateController.add(_asMap(data));
      }
    });

    socket.on('question:open', (data) {
      if (!_questionOpenController.isClosed) {
        _questionOpenController.add(_asMap(data));
      }
    });

    socket.on('question:closed', (data) {
      if (!_questionClosedController.isClosed) {
        _questionClosedController.add(_asMap(data));
      }
    });

    socket.on('leaderboard:update', (data) {
      if (!_leaderboardController.isClosed) {
        _leaderboardController.add(_asMap(data));
      }
    });

    socket.on('error', (data) {
      if (!_errorController.isClosed) {
        _errorController.add(_asMap(data));
      }
    });

    _socket = socket;
    socket.connect();
  }

  /// Soumet une réponse via `answer:submit` et attend l'accusé serveur.
  Future<void> submitAnswer({
    required String sessionId,
    required String questionId,
    required List<String> selectedOptionIds,
  }) async {
    final socket = _socket;
    if (socket == null) return;

    final completer = Completer<void>();
    socket.emitWithAck(
      'answer:submit',
      <String, dynamic>{
        'sessionId': sessionId,
        'questionId': questionId,
        'selectedOptionIds': selectedOptionIds,
      },
      ack: (dynamic response) {
        if (completer.isCompleted) return;
        if (response is Map && response['error'] != null) {
          final err = response['error'];
          final msg = err is Map
              ? (err['message'] ?? 'Erreur de soumission').toString()
              : err.toString();
          completer.completeError(StateError(msg));
        } else {
          completer.complete();
        }
      },
    );

    return completer.future.timeout(
      const Duration(seconds: 5),
      onTimeout: () {},
    );
  }

  /// Ferme la connexion WebSocket courante.
  void disconnect() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
  }

  /// Libère les contrôleurs de flux lors de la fermeture du BLoC.
  Future<void> dispose() async {
    disconnect();
    await _sessionStateController.close();
    await _questionOpenController.close();
    await _questionClosedController.close();
    await _leaderboardController.close();
    await _errorController.close();
  }
}
