import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../infrastructure/logger.js';

const { Pool } = pg;
const migrationNamePattern = /^\d{3,}_[a-z0-9_]+\.sql$/;

export async function runMigrations(
  database: pg.Pool,
  migrationDirectory = join(process.cwd(), 'migrations'),
): Promise<void> {
  await database.query(`
      CREATE TABLE IF NOT EXISTS fiscalai_schema_migrations (
        name text PRIMARY KEY,
        checksum text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

  const files = (await readdir(migrationDirectory))
    .filter((file) => migrationNamePattern.test(file))
    .sort((left, right) => left.localeCompare(right));

  for (const name of files) {
    const sql = await readFile(join(migrationDirectory, name), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const client = await database.connect();

    try {
      await client.query('BEGIN');
      await client.query("SELECT pg_advisory_xact_lock(hashtext('fiscalai_schema_migrations'))");
      const existing = await client.query<{ checksum: string }>(
        'SELECT checksum FROM fiscalai_schema_migrations WHERE name = $1',
        [name],
      );

      if (existing.rowCount) {
        if (existing.rows[0]?.checksum !== checksum) {
          throw new Error(`Checksum divergente para migration já aplicada: ${name}`);
        }
        await client.query('COMMIT');
        logger.info({ migration: name }, 'Migration já aplicada; ignorando');
        continue;
      }

      await client.query(sql);
      await client.query(
        'INSERT INTO fiscalai_schema_migrations (name, checksum) VALUES ($1, $2)',
        [name, checksum],
      );
      await client.query('COMMIT');
      logger.info({ migration: name }, 'Migration aplicada');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  if (files.length === 0) {
    logger.info('Nenhuma migration pendente encontrada');
  }
}

async function main(): Promise<void> {
  const database = new Pool({
    connectionString: env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 2_000,
  });

  try {
    await runMigrations(database);
  } catch (error) {
    logger.error(
      { errorType: error instanceof Error ? error.name : 'UnknownError' },
      'Falha ao executar migrations',
    );
    process.exitCode = 1;
  } finally {
    await database.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void main();
}
