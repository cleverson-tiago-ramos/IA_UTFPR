import type { Pool, PoolClient, QueryResultRow } from 'pg';
import {
  PersistenceError,
  toPersistenceError,
} from '../../shared/persistence/persistence-error.js';
import type { CreateHumanReviewInput, HumanReview } from './human-review.schemas.js';

export interface HumanReviewRepository {
  create(input: CreateHumanReviewInput, executor?: PoolClient): Promise<HumanReview>;
}

type ReviewRow = QueryResultRow & {
  id: string;
  draft_proposal_id: string;
  proposal_version: number;
  reviewer_user_id: string;
  decision: HumanReview['decision'];
  reviewed_proposal_sha256: string;
  comment: string | null;
  reviewed_at: Date;
};

function mapReview(row: ReviewRow): HumanReview {
  return {
    id: row.id,
    draftProposalId: row.draft_proposal_id,
    proposalVersion: row.proposal_version,
    reviewerUserId: row.reviewer_user_id,
    decision: row.decision,
    reviewedProposalSha256: row.reviewed_proposal_sha256,
    comment: row.comment,
    reviewedAt: row.reviewed_at,
  };
}

export function createHumanReviewRepository(pool: Pool): HumanReviewRepository {
  return {
    async create(input, executor?: PoolClient) {
      const database = executor ?? pool;
      try {
        const result = await database.query<ReviewRow>(
          `INSERT INTO human_reviews (
             draft_proposal_id, proposal_version, reviewer_user_id, decision,
             reviewed_proposal_sha256, comment
           )
           SELECT proposal.id, proposal.proposal_version, $3, $4, proposal.proposal_sha256, $5
             FROM draft_proposals AS proposal
             JOIN users AS reviewer ON reviewer.id = $3
            WHERE proposal.id = $1
              AND proposal.proposal_version = $2
              AND reviewer.status = 'active'
              AND reviewer.role IN ('reviewer', 'admin')
           RETURNING id, draft_proposal_id, proposal_version, reviewer_user_id,
                     decision, reviewed_proposal_sha256, comment, reviewed_at`,
          [
            input.draftProposalId,
            input.proposalVersion,
            input.reviewerUserId,
            input.decision,
            input.comment ?? null,
          ],
        );
        const row = result.rows[0];
        if (!row) {
          throw new PersistenceError('NOT_FOUND', 'Proposta ou revisor autorizado não encontrado.');
        }
        return mapReview(row);
      } catch (error) {
        throw toPersistenceError(error);
      }
    },
  };
}
