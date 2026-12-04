import { Router } from 'express';
import type { ReadinessCheck } from './readiness.js';

export function createHealthRouter(readinessCheck: ReadinessCheck): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'fiscalai-api',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/ready', async (_req, res, next) => {
    try {
      const result = await readinessCheck();
      res.status(result.ready ? 200 : 503).json({
        status: result.ready ? 'ready' : 'not_ready',
        dependencies: result.dependencies,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
