import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';
import { app } from '../src/server.js';

describe('T17 — production server & health route', () => {
  it('GET /api/v1/health returns 200 ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });

  it('returns the single NOT_FOUND error format for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  it('accepts a MongoDB Atlas mongodb+srv URI in production env', () => {
    const env = loadEnv({
      NODE_ENV: 'production',
      PORT: '3000',
      MONGODB_URI: 'mongodb+srv://evalio_user:example_pass@cluster0.example.mongodb.net/evalio',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
    });

    expect(env.NODE_ENV).toBe('production');
    expect(env.PORT).toBe(3000);
    expect(env.MONGODB_URI).toMatch(/^mongodb\+srv:\/\//);
  });
});
