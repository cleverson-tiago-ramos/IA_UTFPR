import { z } from 'zod';

export const issuerCompanySchema = z.object({
  id: z.string().uuid(),
  demoCode: z.string().min(1),
  displayName: z.string().min(1),
  status: z.enum(['active', 'disabled']),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const createIssuerCompanySchema = z.object({
  demoCode: z.string().trim().min(1).max(64),
  displayName: z.string().trim().min(1).max(200),
});

export const listIssuerCompaniesFilterSchema = z.object({
  status: z.enum(['active', 'disabled']).optional(),
  search: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type IssuerCompany = z.infer<typeof issuerCompanySchema>;
export type CreateIssuerCompanyInput = z.infer<typeof createIssuerCompanySchema>;
export type ListIssuerCompaniesFilters = z.infer<typeof listIssuerCompaniesFilterSchema>;
