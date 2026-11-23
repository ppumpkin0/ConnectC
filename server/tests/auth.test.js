// Auth API tests (SQ#5: one happy path and one rejection).
// request.agent() keeps cookies between requests, like a real browser holding the session cookie.
const request = require('supertest');
const app = require('../src/app');
const { testOutbox } = require('../src/utils/mailer');
const { closeApp } = require('./helpers');

afterAll(() => closeApp(app));

describe('auth', () => {
  test('happy path: register → verify → login → me → logout  [FR-001, 003, 004, 006]', async () => {
    const agent = request.agent(app);
    const email = 'new.student@students.towson.edu';
    const password = 'correct horse battery staple';

    const reg = await agent.post('/api/auth/register').send({ displayName: 'New Student', email, password });
    expect(reg.status).toBe(201);

    // Can't log in before verifying (FR-003)
    const early = await agent.post('/api/auth/login').send({ email, password });
    expect(early.status).toBe(403);

    // Read the "emailed" link from the test outbox and verify
    const { link } = testOutbox.find((m) => m.to === email);
    const token = new URL(link).searchParams.get('token');
    expect((await agent.post('/api/auth/verify').send({ token })).status).toBe(200);
    // The token is single-use (SC#6)
    expect((await agent.post('/api/auth/verify').send({ token })).status).toBe(400);

    const login = await agent.post('/api/auth/login').send({ email, password });
    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe(email);
    expect(login.body.user.password_hash).toBeUndefined(); // never leak the hash (SC#10)
    // OR#9: created_at must be stored in UTC (within 2 minutes of now), not the server's local time
    expect(Math.abs(new Date(login.body.user.createdAt) - Date.now())).toBeLessThan(2 * 60 * 1000);

    expect((await agent.get('/api/auth/me')).body.user.email).toBe(email);
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/auth/me')).body.user).toBeNull();
  });

  test('rejection: non-Towson email, short password, and wrong password are refused  [FR-002, FR-005, SC#3]', async () => {
    const bad = await request(app)
      .post('/api/auth/register')
      .send({ displayName: 'Outsider', email: 'someone@gmail.com', password: 'short' });
    expect(bad.status).toBe(400);
    expect(bad.body.errors.email).toMatch(/Towson/);
    expect(bad.body.errors.password).toMatch(/15/);

    // FR-005: a wrong password and an unknown email produce the SAME message
    const wrongPw = await request(app).post('/api/auth/login').send({ email: 'cf.sam@students.towson.edu', password: 'not-the-right-password' });
    const noUser = await request(app).post('/api/auth/login').send({ email: 'nobody@students.towson.edu', password: 'not-the-right-password' });
    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPw.body.error).toBe(noUser.body.error);
  });
});
