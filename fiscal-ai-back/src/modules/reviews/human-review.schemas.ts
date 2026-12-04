import { z } from 'zod';

export const createHumanReviewSchema = z.object({
  draftProposalId: z.string().uuid(),
  proposalVersion: z.number().int().positive(),
  reviewerUserId: z.string().uuid(),
  decision: z.enum(['approved', 'rejected', 'changes_requested']),
  comment: z.string().trim().max(2_000).nullable().optional(),
});

export const humanReviewSchema = createHumanReviewSchema.extend({
  id: z.string().uuid(),
  reviewedProposalSha256: z.string().regex(/^[0-9a-f]{64}$/),
  reviewedAt: z.coerce.date(),
});

export type CreateHumanReviewInput = z.infer<typeof createHumanReviewSchema>;
export type HumanReview = z.infer<typeof humanReviewSchema>;
