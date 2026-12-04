import type { Pool, PoolClient, QueryResultRow } from 'pg';
import { toPage, type Page } from '../../shared/persistence/pagination.js';
import { toPersistenceError } from '../../shared/persistence/persistence-error.js';
import type { ListProcessingBatchesFilters, ProcessingBatch } from './batch.schemas.js';

export interface ProcessingBatchRepository {
  findById(id: string, issuerCompanyId: string): Promise<ProcessingBatch | null>;
  list(filters: ListProcessingBatchesFilters): Promise<Page<ProcessingBatch>>;
  create(
    input: {
      issuerCompanyId: string;
      importedFileId?: string | null | undefined;
      createdByUserId: string;
      idempotencyKey?: string | null | undefined;
      schemaVersion: string;
    },
    executor?: PoolClient,
  ): Promise<ProcessingBatch>;
}

type BatchRow = QueryResultRow & {
  id: string;
  issuer_company_id: string;
  imported_file_id: string | null;
  created_by_user_id: string;
  schema_version: string;
  status: ProcessingBatch['status'];
  submitted_at: Date;
  created_at: Date;
  updated_at: Date;
};

const columns = `id, issuer_company_id, imported_file_id, created_by_user_id, schema_version, status, submitted_at, created_at, updated_at`;

function mapBatch(row: BatchRow): ProcessingBatch {
  return {
    id: row.id,
    issuerCompanyId: row.issuer_company_id,
    importedFileId: row.imported_file_id,
    createdByUserId: row.created_by_user_id,
    schemaVersion: row.schema_version,
    status: row.status,
    submittedAt: row.submitted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createProcessingBatchRepository(pool: Pool): ProcessingBatchRepository {
  return {
    async findById(id, issuerCompanyId) {
      try {
        const result = await pool.query<BatchRow>(
          `SELECT ${columns} FROM processing_batches WHERE id = $1 AND issuer_company_id = $2 LIMIT 1`,
          [id, issuerCompanyId],
        );
        return result.rows[0] ? mapBatch(result.rows[0]) : null;
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async list(filters) {
      const conditions = ['issuer_company_id = $1'];
      const values: unknown[] = [filters.issuerCompanyId];
      if (filters.status) {
        values.push(filters.status);
        conditions.push(`status = $${values.length}`);
      }
      const whereClause = `WHERE ${conditions.join(' AND ')}`;

      try {
        const count = await pool.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM processing_batches ${whereClause}`,
          values,
        );
        const total = Number(count.rows[0]?.total ?? 0);
        const pageValues = [...values, filters.limit, filters.offset];
        const rows = await pool.query<BatchRow>(
          `SELECT ${columns} FROM processing_batches ${whereClause}
           ORDER BY submitted_at DESC, id DESC
           LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`,
          pageValues,
        );
        return toPage(rows.rows.map(mapBatch), total, filters);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async create(input, executor?: PoolClient) {
      const database = executor ?? pool;
      try {
        const result = await database.query<BatchRow>(
          `INSERT INTO processing_batches
             (issuer_company_id, imported_file_id, created_by_user_id, idempotency_key, schema_version)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING ${columns}`,
          [
            input.issuerCompanyId,
            input.importedFileId ?? null,
            input.createdByUserId,
            input.idempotencyKey ?? null,
            input.schemaVersion,
          ],
        );
        const row = result.rows[0];
        if (!row) throw new Error('PostgreSQL não retornou o lote criado.');
        return mapBatch(row);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },
  };
}
