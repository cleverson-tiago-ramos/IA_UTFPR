import { withTransaction } from '../../shared/persistence/transaction.js';
import type { Pool } from 'pg';
import {
  createIssuerCompanySchema,
  listIssuerCompaniesFilterSchema,
  type CreateIssuerCompanyInput,
  type ListIssuerCompaniesFilters,
} from './company.schemas.js';
import type { IssuerCompanyRepository } from './company.repository.js';

export class IssuerCompanyService {
  constructor(
    private readonly pool: Pool,
    private readonly repository: IssuerCompanyRepository,
  ) {}

  async create(input: CreateIssuerCompanyInput) {
    const validatedInput = createIssuerCompanySchema.parse(input);
    return withTransaction(this.pool, (client) => this.repository.create(validatedInput, client));
  }

  async list(filters: ListIssuerCompaniesFilters) {
    const validatedFilters = listIssuerCompaniesFilterSchema.parse(filters);
    return this.repository.list(validatedFilters);
  }
}
