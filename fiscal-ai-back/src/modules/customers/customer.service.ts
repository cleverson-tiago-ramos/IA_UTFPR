import type { Pool } from 'pg';
import { withTransaction } from '../../shared/persistence/transaction.js';
import {
  createCustomerSchema,
  listCustomersFilterSchema,
  type CreateCustomerInput,
  type ListCustomersFilters,
} from './customer.schemas.js';
import type { CustomerRepository } from './customer.repository.js';

export class CustomerService {
  constructor(
    private readonly pool: Pool,
    private readonly repository: CustomerRepository,
  ) {}

  async create(input: CreateCustomerInput) {
    const validated = createCustomerSchema.parse(input);
    return withTransaction(this.pool, (client) => this.repository.create(validated, client));
  }

  async list(filters: ListCustomersFilters) {
    return this.repository.list(listCustomersFilterSchema.parse(filters));
  }
}
