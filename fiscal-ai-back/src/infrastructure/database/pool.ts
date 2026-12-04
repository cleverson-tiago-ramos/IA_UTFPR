import pg from 'pg';
import { env } from '../../config/env.js';
import { logger } from '../logger.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});

pool.on('error', (error: Error) => {
  logger.error({ errorType: error.name }, 'Erro em conexão ociosa do PostgreSQL');
});
