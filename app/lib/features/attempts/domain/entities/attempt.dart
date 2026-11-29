import 'package:equatable/equatable.dart';

/// Entité Attempt (domain).
class Attempt extends Equatable {
  final String id;
  final String status;
  final int exitCount;

  const Attempt({required this.id, required this.status, this.exitCount = 0});

  @override
  List<Object?> get props => [id, status, exitCount];
}
