import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { errorHandler } from './api/middleware/error-handler.js';
import { notFoundHandler } from './api/middleware/not-found.js';
import { requestIdMiddleware, type RequestWithId } from './api/middleware/request-id.js';
import { createHealthRouter } from './api/health/routes.js';
import { checkReadiness, type ReadinessCheck } from './api/health/readiness.js';
import { openApiDocument } from './api/openapi.js';
import { logger } from './infrastructure/logger.js';

export function createApp(readinessCheck: ReadinessCheck = checkReadiness): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      methods: ['GET', 'OPTIONS'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as RequestWithId).requestId,
      customProps: (req) => ({ requestId: (req as RequestWithId).requestId }),
    }),
  );

  app.use('/api/v1', createHealthRouter(readinessCheck));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
