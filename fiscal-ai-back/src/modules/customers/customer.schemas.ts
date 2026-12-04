import { z } from 'zod';

const booleanFilterSchema = z.union([
  z.boolean(),
  z.enum(['true', 'false']).transform((value) => value === 'true'),
]);

export const customerSchema = z.object({
  id: z.string().uuid(),
  issuerCompanyId: z.string().uuid(),
  customerCode: z.string().min(1),
  displayName: z.string().min(1),
  contactEmail: z.string().email().nullable(),
  isActive: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const createCustomerSchema = z.object({
  issuerCompanyId: z.string().uuid(),
  customerCode: z.string().trim().min(1).max(64),
  displayName: z.string().trim().min(1).max(200),
  contactEmail: z.string().email().max(254).nullable().optional(),
});

export const listCustomersFilterSchema = z.object({
  issuerCompanyId: z.string().uuid(),
  search: z.string().trim().max(120).optional(),
  isActive: booleanFilterSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type Customer = z.infer<typeof customerSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type ListCustomersFilters = z.infer<typeof listCustomersFilterSchema>;
