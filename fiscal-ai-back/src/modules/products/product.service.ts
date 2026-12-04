import type { Pool } from 'pg';
import { withTransaction } from '../../shared/persistence/transaction.js';
import {
  createProductSchema,
  listProductsFilterSchema,
  type CreateProductInput,
  type ListProductsFilters,
} from './product.schemas.js';
import type { ProductRepository } from './product.repository.js';

export class ProductService {
  constructor(
    private readonly pool: Pool,
    private readonly repository: ProductRepository,
  ) {}

  async create(input: CreateProductInput) {
    const validated = createProductSchema.parse(input);
    return withTransaction(this.pool, (client) => this.repository.create(validated, client));
  }

  async list(filters: ListProductsFilters) {
    return this.repository.list(listProductsFilterSchema.parse(filters));
  }
}
