import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3005),
  CORS_ORIGIN: z.string().default('http://127.0.0.1:5175,http://localhost:5175'),
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://fiscalai_dev:fiscalai_local_only@127.0.0.1:5435/fiscalai'),
  REDIS_URL: z.string().url().default('redis://127.0.0.1:6385'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  OLLAMA_BASE_URL: z.string().url().default('http://127.0.0.1:11434'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Configuração de ambiente inválida:', parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsedEnv.data;
