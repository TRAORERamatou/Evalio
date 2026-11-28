import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/entities/user.dart';
import '../../domain/repositories/auth_repository.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';

/// État du formulaire de connexion.
class LoginState extends Equatable {
  final String email;
  final String password;
  final bool isSubmitting;
  final String? errorMessage;
  final Map<String, List<String>>? fieldErrors;

  const LoginState({
    this.email = '',
    this.password = '',
    this.isSubmitting = false,
    this.errorMessage,
    this.fieldErrors,
  });

  LoginState copyWith({
    String? email,
    String? password,
    bool? isSubmitting,
    String? errorMessage,
    Map<String, List<String>>? fieldErrors,
    bool clearError = false,
    bool clearFieldErrors = false,
  }) {
    return LoginState(
      email: email ?? this.email,
      password: password ?? this.password,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      fieldErrors: clearFieldErrors ? null : (fieldErrors ?? this.fieldErrors),
    );
  }

  @override
  List<Object?> get props =>
      [email, password, isSubmitting, errorMessage, fieldErrors];
}

/// Cubit gérant le formulaire de connexion.
class LoginCubit extends Cubit<LoginState> {
  final AuthRepository _repository;
  final AuthBloc _authBloc;

  LoginCubit({
    required AuthRepository repository,
    required AuthBloc authBloc,
  })  : _repository = repository,
        _authBloc = authBloc,
        super(const LoginState());

  void emailChanged(String value) => emit(state.copyWith(email: value));
  void passwordChanged(String value) => emit(state.copyWith(password: value));

  Future<void> submit() async {
    emit(state.copyWith(
      isSubmitting: true,
      clearError: true,
      clearFieldErrors: true,
    ));
    final result = await _repository.login(
      email: state.email,
      password: state.password,
    );
    if (result is Success<User>) {
      _authBloc.add(AuthLoggedIn(result.value));
      emit(state.copyWith(isSubmitting: false));
    } else {
      final failure = (result as FailureResult<dynamic>).failure;
      Map<String, List<String>>? fieldErrors;
      String? message;
      if (failure is ValidationFailure) {
        fieldErrors = failure.fieldErrors;
        message = failure.message;
      } else if (failure is Failure) {
        message = failure.message;
      } else {
        message = failure?.toString();
      }
      emit(state.copyWith(
        isSubmitting: false,
        errorMessage: message,
        fieldErrors: fieldErrors,
      ));
    }
  }
}
