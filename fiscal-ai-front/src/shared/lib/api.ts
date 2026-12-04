import axios from 'axios';
import { z } from 'zod';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  timeout: 5_000,
  headers: { Accept: 'application/json' },
});

const apiHealthSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  timestamp: z.string().datetime(),
});

export type ApiHealth = z.infer<typeof apiHealthSchema>;

export async function fetchApiHealth(): Promise<ApiHealth> {
  const response = await api.get<unknown>('/health');
  return apiHealthSchema.parse(response.data);
}
