import { z } from 'zod';

export const batchStatusSchema = z.enum([
  'submitted',
  'queued',
  'processing',
  'review_required',
  'completed',
  'failed',
  'cancelled',
]);

export const processingBatchSchema = z.object({
  id: z.string().uuid(),
  issuerCompanyId: z.string().uuid(),
  importedFileId: z.string().uuid().nullable(),
  createdByUserId: z.string().uuid(),
  schemaVersion: z.string().min(1),
  status: batchStatusSchema,
  submittedAt: z.coerce.date(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const createProcessingBatchSchema = z.object({
  issuerCompanyId: z.string().uuid(),
  importedFileId: z.string().uuid().nullable().optional(),
  createdByUserId: z.string().uuid(),
  idempotencyKey: z.string().trim().min(1).max(128).nullable().optional(),
  schemaVersion: z.string().trim().min(1).max(32),
});

export const listProcessingBatchesFilterSchema = z.object({
  issuerCompanyId: z.string().uuid(),
  status: batchStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type ProcessingBatch = z.infer<typeof processingBatchSchema>;
export type CreateProcessingBatchInput = z.infer<typeof createProcessingBatchSchema>;
export type ListProcessingBatchesFilters = z.infer<typeof listProcessingBatchesFilterSchema>;
