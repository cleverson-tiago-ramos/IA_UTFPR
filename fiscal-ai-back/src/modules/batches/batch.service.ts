import type { Pool } from 'pg';
import { withTransaction } from '../../shared/persistence/transaction.js';
import {
  createProcessingBatchSchema,
  listProcessingBatchesFilterSchema,
  type CreateProcessingBatchInput,
  type ListProcessingBatchesFilters,
} from './batch.schemas.js';
import type { ProcessingBatchRepository } from './batch.repository.js';

export class ProcessingBatchService {
  constructor(
    private readonly pool: Pool,
    private readonly repository: ProcessingBatchRepository,
  ) {}

  async create(input: CreateProcessingBatchInput) {
    const validatedInput = createProcessingBatchSchema.parse(input);
    return withTransaction(this.pool, (client) => this.repository.create(validatedInput, client));
  }

  async list(filters: ListProcessingBatchesFilters) {
    return this.repository.list(listProcessingBatchesFilterSchema.parse(filters));
  }
}
