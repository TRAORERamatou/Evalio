import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:equatable/equatable.dart';

import '../../../../core/error/failure.dart';
import '../../../../core/error/result.dart';
import '../../domain/entities/user.dart';
import '../../domain/repositories/auth_repository.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';

/// État du formulaire d'inscription.
class RegisterState extends Equatable {
  final String firstName;
  final String lastName;
  final String email;
  final String password;
  final String? studentId;
  final bool isSubmitting;
  final String? errorMessage;
  final Map<String, List<String>>? fieldErrors;

  const RegisterState({
    this.firstName = '',
    this.lastName = '',
    this.email = '',
    this.password = '',
    this.studentId,
    this.isSubmitting = false,
    this.errorMessage,
    this.fieldErrors,
  });

  RegisterState copyWith({
    String? firstName,
    String? lastName,
    String? email,
    String? password,
    String? studentId,
    bool? isSubmitting,
    String? errorMessage,
    Map<String, List<String>>? fieldErrors,
    bool clearError = false,
    bool clearFieldErrors = false,
  }) {
    return RegisterState(
      firstName: firstName ?? this.firstName,
      lastName: lastName ?? this.lastName,
      email: email ?? this.email,
      password: password ?? this.password,
      studentId: studentId ?? this.studentId,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      fieldErrors: clearFieldErrors ? null : (fieldErrors ?? this.fieldErrors),
    );
  }

  @override
  List<Object?> get props => [
        firstName,
        lastName,
        email,
        password,
        studentId,
        isSubmitting,
        errorMessage,
        fieldErrors,
      ];
}

/// Cubit gérant le formulaire d'inscription.
class RegisterCubit extends Cubit<RegisterState> {
  final AuthRepository _repository;
  final AuthBloc _authBloc;

  RegisterCubit({
    required AuthRepository repository,
    required AuthBloc authBloc,
  })  : _repository = repository,
        _authBloc = authBloc,
        super(const RegisterState());

  void firstNameChanged(String v) => emit(state.copyWith(firstName: v));
  void lastNameChanged(String v) => emit(state.copyWith(lastName: v));
  void emailChanged(String v) => emit(state.copyWith(email: v));
  void passwordChanged(String v) => emit(state.copyWith(password: v));
  void studentIdChanged(String v) =>
      emit(state.copyWith(studentId: v.isEmpty ? null : v));

  Future<void> submit() async {
    emit(state.copyWith(
      isSubmitting: true,
      clearError: true,
      clearFieldErrors: true,
    ));
    final result = await _repository.register(
      email: state.email,
      password: state.password,
      firstName: state.firstName,
      lastName: state.lastName,
      studentId: state.studentId,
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
