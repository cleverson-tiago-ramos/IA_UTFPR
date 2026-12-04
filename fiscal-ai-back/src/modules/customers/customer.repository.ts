import type { Pool, PoolClient, QueryResultRow } from 'pg';
import { toPage, type Page } from '../../shared/persistence/pagination.js';
import { toPersistenceError } from '../../shared/persistence/persistence-error.js';
import type { Customer, ListCustomersFilters } from './customer.schemas.js';

export interface CustomerRepository {
  findById(id: string, issuerCompanyId: string): Promise<Customer | null>;
  list(filters: ListCustomersFilters): Promise<Page<Customer>>;
  create(
    input: {
      issuerCompanyId: string;
      customerCode: string;
      displayName: string;
      contactEmail?: string | null | undefined;
    },
    executor?: PoolClient,
  ): Promise<Customer>;
}

type CustomerRow = QueryResultRow & {
  id: string;
  issuer_company_id: string;
  customer_code: string;
  display_name: string;
  contact_email: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
};

const columns = `id, issuer_company_id, customer_code, display_name, contact_email, is_active, created_at, updated_at`;

function mapCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    issuerCompanyId: row.issuer_company_id,
    customerCode: row.customer_code,
    displayName: row.display_name,
    contactEmail: row.contact_email,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createCustomerRepository(pool: Pool): CustomerRepository {
  return {
    async findById(id, issuerCompanyId) {
      try {
        const result = await pool.query<CustomerRow>(
          `SELECT ${columns} FROM customers WHERE id = $1 AND issuer_company_id = $2 LIMIT 1`,
          [id, issuerCompanyId],
        );
        return result.rows[0] ? mapCustomer(result.rows[0]) : null;
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async list(filters) {
      const conditions = ['issuer_company_id = $1'];
      const values: unknown[] = [filters.issuerCompanyId];

      if (filters.isActive !== undefined) {
        values.push(filters.isActive);
        conditions.push(`is_active = $${values.length}`);
      }
      if (filters.search) {
        values.push(`%${filters.search}%`);
        conditions.push(
          `(display_name ILIKE $${values.length} OR customer_code ILIKE $${values.length})`,
        );
      }

      const whereClause = `WHERE ${conditions.join(' AND ')}`;
      try {
        const count = await pool.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM customers ${whereClause}`,
          values,
        );
        const total = Number(count.rows[0]?.total ?? 0);
        const pageValues = [...values, filters.limit, filters.offset];
        const rows = await pool.query<CustomerRow>(
          `SELECT ${columns} FROM customers ${whereClause}
           ORDER BY display_name ASC, id ASC
           LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`,
          pageValues,
        );
        return toPage(rows.rows.map(mapCustomer), total, filters);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async create(input, executor?: PoolClient) {
      const database = executor ?? pool;
      try {
        const result = await database.query<CustomerRow>(
          `INSERT INTO customers (issuer_company_id, customer_code, display_name, contact_email)
           VALUES ($1, $2, $3, $4)
           RETURNING ${columns}`,
          [
            input.issuerCompanyId,
            input.customerCode,
            input.displayName,
            input.contactEmail ?? null,
          ],
        );
        const row = result.rows[0];
        if (!row) throw new Error('PostgreSQL não retornou o cliente criado.');
        return mapCustomer(row);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },
  };
}
