export type PersistenceErrorCode =
  'CONSTRAINT_VIOLATION' | 'NOT_FOUND' | 'CONFLICT' | 'DATABASE_UNAVAILABLE' | 'DATABASE_ERROR';

export class PersistenceError extends Error {
  constructor(
    public readonly code: PersistenceErrorCode,
    message: string,
    public readonly constraint?: string,
  ) {
    super(message);
    this.name = 'PersistenceError';
  }
}

export function toPersistenceError(error: unknown): PersistenceError {
  if (error instanceof PersistenceError) return error;

  if (typeof error !== 'object' || error === null) {
    return new PersistenceError(
      'DATABASE_ERROR',
      'Não foi possível concluir a operação no banco de dados.',
    );
  }

  const candidate = error as { code?: string; constraint?: string };
  const postgresCode = candidate.code;
  const constraint = candidate.constraint;

  if (postgresCode === '23503' || postgresCode === '23505' || postgresCode === '23514') {
    return new PersistenceError(
      'CONSTRAINT_VIOLATION',
      'A operação viola uma regra de integridade.',
      constraint,
    );
  }

  if (postgresCode === '40001' || postgresCode === '40P01') {
    return new PersistenceError(
      'CONFLICT',
      'A operação teve conflito concorrente e pode ser repetida.',
    );
  }

  if (postgresCode?.startsWith('08') || postgresCode === '57P01') {
    return new PersistenceError('DATABASE_UNAVAILABLE', 'O banco de dados está indisponível.');
  }

  return new PersistenceError(
    'DATABASE_ERROR',
    'Não foi possível concluir a operação no banco de dados.',
  );
}
