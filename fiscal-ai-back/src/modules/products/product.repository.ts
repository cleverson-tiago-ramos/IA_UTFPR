import type { Pool, PoolClient, QueryResultRow } from 'pg';
import { toPage, type Page } from '../../shared/persistence/pagination.js';
import { toPersistenceError } from '../../shared/persistence/persistence-error.js';
import type { ListProductsFilters, Product } from './product.schemas.js';

export interface ProductRepository {
  findById(id: string, issuerCompanyId: string): Promise<Product | null>;
  list(filters: ListProductsFilters): Promise<Page<Product>>;
  create(
    input: {
      issuerCompanyId: string;
      productCode: string;
      displayName: string;
      description?: string | null | undefined;
      unitPrice: string;
    },
    executor?: PoolClient,
  ): Promise<Product>;
}

type ProductRow = QueryResultRow & {
  id: string;
  issuer_company_id: string;
  product_code: string;
  display_name: string;
  description: string | null;
  unit_price: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
};

const columns = `id, issuer_company_id, product_code, display_name, description, unit_price::text AS unit_price, is_active, created_at, updated_at`;

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    issuerCompanyId: row.issuer_company_id,
    productCode: row.product_code,
    displayName: row.display_name,
    description: row.description,
    unitPrice: row.unit_price,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createProductRepository(pool: Pool): ProductRepository {
  return {
    async findById(id, issuerCompanyId) {
      try {
        const result = await pool.query<ProductRow>(
          `SELECT ${columns} FROM products WHERE id = $1 AND issuer_company_id = $2 LIMIT 1`,
          [id, issuerCompanyId],
        );
        return result.rows[0] ? mapProduct(result.rows[0]) : null;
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
          `(display_name ILIKE $${values.length} OR product_code ILIKE $${values.length})`,
        );
      }

      const whereClause = `WHERE ${conditions.join(' AND ')}`;
      try {
        const count = await pool.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM products ${whereClause}`,
          values,
        );
        const total = Number(count.rows[0]?.total ?? 0);
        const pageValues = [...values, filters.limit, filters.offset];
        const rows = await pool.query<ProductRow>(
          `SELECT ${columns} FROM products ${whereClause}
           ORDER BY display_name ASC, id ASC
           LIMIT $${pageValues.length - 1} OFFSET $${pageValues.length}`,
          pageValues,
        );
        return toPage(rows.rows.map(mapProduct), total, filters);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },

    async create(input, executor?: PoolClient) {
      const database = executor ?? pool;
      try {
        const result = await database.query<ProductRow>(
          `INSERT INTO products (issuer_company_id, product_code, display_name, description, unit_price)
           VALUES ($1, $2, $3, $4, $5::numeric)
           RETURNING ${columns}`,
          [
            input.issuerCompanyId,
            input.productCode,
            input.displayName,
            input.description ?? null,
            input.unitPrice,
          ],
        );
        const row = result.rows[0];
        if (!row) throw new Error('PostgreSQL não retornou o produto criado.');
        return mapProduct(row);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },
  };
}
