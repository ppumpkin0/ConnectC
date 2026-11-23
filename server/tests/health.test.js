// Smoke test: proves the app boots, connects to MySQL, and handles unknown routes.
// Supertest sends real HTTP requests to the Express app in memory, with no port or browser needed.
const request = require('supertest');
const app = require('../src/app');
const { closeApp } = require('./helpers');

afterAll(() => closeApp(app));

describe('GET /api/health', () => {
  test('happy path: API is up and the database is reachable', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, db: true });
  });

  test('rejection: unknown API route returns a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found.');
  });
});
