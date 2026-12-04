import type { Server } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './infrastructure/logger.js';
import { pool } from './infrastructure/database/pool.js';
import { closeRedis } from './infrastructure/redis/client.js';

const app = createApp();
const server: Server = app.listen(env.PORT, '127.0.0.1', () => {
  logger.info({ port: env.PORT }, 'FiscalAI API em execução');
});
let isShuttingDown = false;

function shutdown(signal: NodeJS.Signals): void {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ signal }, 'Iniciando encerramento gracioso');

  const timeout = setTimeout(() => {
    logger.error('Tempo limite de encerramento excedido');
    process.exit(1);
  }, 10_000);
  timeout.unref();

  const closeHttpServer = new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

  void closeHttpServer
    .then(() => Promise.allSettled([pool.end(), closeRedis()]))
    .then((results) => {
      clearTimeout(timeout);
      const failures = results.filter((result) => result.status === 'rejected');
      if (failures.length > 0) {
        logger.error(
          { failureCount: failures.length },
          'Uma ou mais dependências não encerraram corretamente',
        );
        process.exitCode = 1;
      } else {
        logger.info('Servidor encerrado com sucesso');
      }
    })
    .catch((error: unknown) => {
      clearTimeout(timeout);
      logger.error(
        { errorType: error instanceof Error ? error.name : 'UnknownError' },
        'Falha ao encerrar o servidor HTTP',
      );
      process.exitCode = 1;
    });
}

server.on('error', (error) => {
  logger.fatal({ err: error }, 'Falha ao iniciar o servidor HTTP');
  process.exitCode = 1;
});

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
