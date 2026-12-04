import type { Pool } from 'pg';
import { withTransaction } from '../../shared/persistence/transaction.js';
import type { HumanReviewRepository } from './human-review.repository.js';
import { createHumanReviewSchema, type CreateHumanReviewInput } from './human-review.schemas.js';

export class HumanReviewService {
  constructor(
    private readonly pool: Pool,
    private readonly repository: HumanReviewRepository,
  ) {}

  async create(input: CreateHumanReviewInput) {
    const validated = createHumanReviewSchema.parse(input);
    return withTransaction(this.pool, (client) => this.repository.create(validated, client));
  }
}
