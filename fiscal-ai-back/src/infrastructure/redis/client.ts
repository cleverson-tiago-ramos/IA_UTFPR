import { Redis } from 'ioredis';
import { env } from '../../config/env.js';

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  connectTimeout: 1_000,
  maxRetriesPerRequest: 1,
  retryStrategy: (attempt) => (attempt <= 2 ? Math.min(attempt * 250, 500) : null),
});

export async function closeRedis(): Promise<void> {
  if (redis.status === 'ready') {
    await redis.quit();
    return;
  }

  redis.disconnect();
}
