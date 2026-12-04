import type { Pool, PoolClient, QueryResultRow } from 'pg';
import type { IssuerCompany, ListIssuerCompaniesFilters } from './company.schemas.js';
import { toPersistenceError } from '../../shared/persistence/persistence-error.js';
import { toPage, type Page } from '../../shared/persistence/pagination.js';

export interface IssuerCompanyRepository {
  findById(id: string): Promise<IssuerCompany | null>;
  list(filters: ListIssuerCompaniesFilters): Promise<Page<IssuerCompany>>;
  create(
    input: { demoCode: string; displayName: string },
    executor?: PoolClient,
  ): Promise<IssuerCompany>;
}

type CompanyRow = QueryResultRow & {
  id: string;
  demo_code: string;
  display_name: string;
  status: 'active' | 'disabled';
  created_at: Date;
  updated_at: Date;
};

const companyColumns = `
  id,
  demo_code,
  display_name,
  status,
  created_at,
  updated_at
`;

function mapCompany(row: CompanyRow): IssuerCompany {
  return {
    id: row.id,
    demoCode: row.demo_code,
    displayName: row.display_name,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createIssuerCompanyRepository(pool: Pool): IssuerCompanyRepository {
  return {
    async findById(id) {
      try {
        const result = await pool.query<CompanyRow>(
          `SELECT ${companyColumns} FROM issuer_companies WHERE id = $1 LIMIT 1`,
          [id],
        );
        return result.rows[0] ? mapCompany(result.rows[0]) : null;
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async list(filters) {
      const conditions: string[] = [];
      const values: unknown[] = [];

      if (filters.status) {
        values.push(filters.status);
        conditions.push(`status = $${values.length}`);
      }

      if (filters.search) {
        values.push(`%${filters.search}%`);
        conditions.push(
          `(display_name ILIKE $${values.length} OR demo_code ILIKE $${values.length})`,
        );
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      try {
        const countResult = await pool.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM issuer_companies ${whereClause}`,
          values,
        );
        const total = Number(countResult.rows[0]?.total ?? 0);
        const pageValues = [...values, filters.limit, filters.offset];
        const result = await pool.query<CompanyRow>(
          `SELECT ${companyColumns}
             FROM issuer_companies
             ${whereClause}
            ORDER BY display_name ASC, id ASC
            LIMIT $${pageValues.length - 1}
           OFFSET $${pageValues.length}`,
          pageValues,
        );

        return toPage(result.rows.map(mapCompany), total, filters);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async create(input, executor?: PoolClient) {
      const database = executor ?? pool;
      try {
        const result = await database.query<CompanyRow>(
          `INSERT INTO issuer_companies (demo_code, display_name)
           VALUES ($1, $2)
           RETURNING ${companyColumns}`,
          [input.demoCode, input.displayName],
        );
        const row = result.rows[0];
        if (!row) throw new Error('PostgreSQL não retornou a empresa criada.');
        return mapCompany(row);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },
  };
}
