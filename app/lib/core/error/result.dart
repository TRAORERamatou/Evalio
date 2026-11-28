/// Résultat typé d'une opération pouvant réussir ou échouer.
///
/// Permet d'éviter les exceptions dans le flux métier : chaque méthode de
/// repository renvoie un [Result] plutôt que de lancer.
sealed class Result<T> {
  const Result();
}

/// Cas de succès : contient la valeur produite.
class Success<T> extends Result<T> {
  final T value;
  const Success(this.value);

  @override
  bool operator ==(Object other) => other is Success<T> && other.value == value;

  @override
  int get hashCode => value.hashCode;

  @override
  String toString() => 'Success($value)';
}

/// Cas d'échec : contient la [Failure] rencontrée.
class FailureResult<T> extends Result<T> {
  final dynamic failure;
  const FailureResult(this.failure);

  @override
  bool operator ==(Object other) =>
      other is FailureResult<T> && other.failure == failure;

  @override
  int get hashCode => failure.hashCode;

  @override
  String toString() => 'FailureResult($failure)';
}
