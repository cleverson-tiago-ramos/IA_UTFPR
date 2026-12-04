import { ZodError } from 'zod';
import type { ErrorRequestHandler } from 'express';
import { logger } from '../../infrastructure/logger.js';

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  void _next;
  const requestId = (req as typeof req & { requestId?: string }).requestId ?? 'unknown';

  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'A requisição contém dados inválidos.',
        requestId,
        details: error.issues.map(({ path, message }) => ({ path: path.join('.'), message })),
      },
    });
    return;
  }

  const statusCode = error instanceof HttpError ? error.statusCode : 500;
  const code = error instanceof HttpError ? error.code : 'INTERNAL_SERVER_ERROR';
  const message = error instanceof HttpError ? error.message : 'Ocorreu um erro interno.';

  if (statusCode >= 500) {
    logger.error(
      { errorType: error instanceof Error ? error.name : 'UnknownError', requestId },
      'Falha ao processar requisição',
    );
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      requestId,
    },
  });
};
