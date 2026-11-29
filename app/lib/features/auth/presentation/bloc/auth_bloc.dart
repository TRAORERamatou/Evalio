import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/error/result.dart';
import '../../data/datasources/auth_local_data_source.dart';
import '../../domain/entities/user.dart';
import '../../domain/repositories/auth_repository.dart';
import 'auth_event.dart';
import 'auth_state.dart';

/// BLoC global gérant la session d'authentification.
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  final AuthRepository _repository;
  final AuthLocalDataSource _local;

  AuthBloc({
    required AuthRepository repository,
    required AuthLocalDataSource local,
  })  : _repository = repository,
        _local = local,
        super(const AuthInitial()) {
    on<AuthStarted>(_onStarted);
    on<AuthLoggedIn>(_onLoggedIn);
    on<AuthLoggedOut>(_onLoggedOut);
  }

  Future<void> _onStarted(
    AuthStarted event,
    Emitter<AuthState> emit,
  ) async {
    emit(const AuthLoading());
    String? token;
    try {
      token = await _local.readAccessToken();
    } catch (_) {
      token = null;
    }
    if (token == null || token.isEmpty) {
      emit(const Unauthenticated());
      return;
    }
    final result = await _repository.currentUser();
    if (result is Success<User>) {
      emit(Authenticated(result.value));
    } else {
      await _local.clearAll();
      emit(const Unauthenticated());
    }
  }

  Future<void> _onLoggedIn(
    AuthLoggedIn event,
    Emitter<AuthState> emit,
  ) async {
    emit(Authenticated(event.user));
  }

  Future<void> _onLoggedOut(
    AuthLoggedOut event,
    Emitter<AuthState> emit,
  ) async {
    await _repository.logout();
    await _local.clearAll();
    emit(const Unauthenticated());
  }
}
