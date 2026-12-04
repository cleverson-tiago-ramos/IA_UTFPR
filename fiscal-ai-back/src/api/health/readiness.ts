import { pool } from '../../infrastructure/database/pool.js';
import { redis } from '../../infrastructure/redis/client.js';

export type DependencyStatus = 'available' | 'unavailable';

export type ReadinessResult = {
  ready: boolean;
  dependencies: {
    postgres: DependencyStatus;
    redis: DependencyStatus;
  };
};

export type ReadinessCheck = () => Promise<ReadinessResult>;

export const checkReadiness: ReadinessCheck = async () => {
  const [postgresResult, redisResult] = await Promise.allSettled([
    pool.query('SELECT 1'),
    redis.ping(),
  ]);

  const dependencies = {
    postgres: postgresResult.status === 'fulfilled' ? 'available' : 'unavailable',
    redis: redisResult.status === 'fulfilled' ? 'available' : 'unavailable',
  } satisfies ReadinessResult['dependencies'];

  return {
    ready: Object.values(dependencies).every((status) => status === 'available'),
    dependencies,
  };
};
