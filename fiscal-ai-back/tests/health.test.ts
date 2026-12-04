import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';

const readyCheck = vi.fn(async () => ({
  ready: true,
  dependencies: { postgres: 'available' as const, redis: 'available' as const },
}));

const app = createApp(readyCheck);

describe('health endpoints', () => {
  it('reports liveness and assigns a request id', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'fiscalai-api' });
    expect(response.headers['x-request-id']).toEqual(expect.any(String));
  });

  it('reports readiness when dependencies are available', async () => {
    const response = await request(app).get('/api/v1/ready');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ready',
      dependencies: { postgres: 'available', redis: 'available' },
    });
    expect(readyCheck).toHaveBeenCalledOnce();
  });

  it('returns 503 when a dependency is unavailable', async () => {
    const notReadyApp = createApp(async () => ({
      ready: false,
      dependencies: { postgres: 'available', redis: 'unavailable' },
    }));

    const response = await request(notReadyApp).get('/api/v1/ready');

    expect(response.status).toBe(503);
    expect(response.body.status).toBe('not_ready');
  });

  it('serves the OpenAPI UI at /docs', async () => {
    const response = await request(app).get('/docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });
});
