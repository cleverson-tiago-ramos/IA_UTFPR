import { z } from 'zod';

const booleanFilterSchema = z.union([
  z.boolean(),
  z.enum(['true', 'false']).transform((value) => value === 'true'),
]);

export const productSchema = z.object({
  id: z.string().uuid(),
  issuerCompanyId: z.string().uuid(),
  productCode: z.string().min(1),
  displayName: z.string().min(1),
  description: z.string().nullable(),
  unitPrice: z.string().regex(/^\d+(\.\d{1,4})?$/),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const createProductSchema = z.object({
  issuerCompanyId: z.string().uuid(),
  productCode: z.string().trim().min(1).max(64),
  displayName: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2_000).nullable().optional(),
  unitPrice: z
    .string()
    .regex(/^\d{1,14}(\.\d{1,4})?$/)
    .default('0'),
});

export const listProductsFilterSchema = z.object({
  issuerCompanyId: z.string().uuid(),
  search: z.string().trim().max(120).optional(),
  isActive: booleanFilterSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type Product = z.infer<typeof productSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type ListProductsFilters = z.infer<typeof listProductsFilterSchema>;
