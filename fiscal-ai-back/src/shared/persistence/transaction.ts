import type { Pool, PoolClient } from 'pg';
import { toPersistenceError } from './persistence-error.js';

export type TransactionWork<T> = (client: PoolClient) => Promise<T>;

export async function withTransaction<T>(pool: Pool, work: TransactionWork<T>): Promise<T> {
  let client: PoolClient | undefined;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    const result = await work(client);
    await client.query('COMMIT');
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted && client) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Preserve the original operation error; the client is released below.
      }
    }
    throw toPersistenceError(error);
  } finally {
    client?.release();
  }
}
