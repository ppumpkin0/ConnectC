// Profile API tests (SQ#5). FR-008, FR-009, FR-010
const request = require('supertest');
const app = require('../src/app');
const { closeApp, loginAs } = require('./helpers');

afterAll(() => closeApp(app));

describe('profile', () => {
  test('happy path: view and update own profile, including clubs  [FR-008, FR-009]', async () => {
    const sam = await loginAs(app, 'sam');
    const before = await sam.get('/api/users/me');
    expect(before.status).toBe(200);
    expect(before.body.profile.clubs.map((c) => c.id).sort()).toEqual([6, 8]);

    const res = await sam.put('/api/users/me').send({
      displayName: 'Sam S.',
      major: 'Exercise Science',
      interests: 'running, cycling',
      clubIds: [7, 8],
    });
    expect(res.status).toBe(200);
    expect(res.body.profile.displayName).toBe('Sam S.');
    expect(res.body.profile.clubs.map((c) => c.id).sort()).toEqual([7, 8]);
  });

  test('rejection: not logged in → 401; delete with wrong password → 400 and account kept  [SC#4, FR-010]', async () => {
    expect((await request(app).get('/api/users/me')).status).toBe(401);
    expect((await request(app).put('/api/users/me').send({ displayName: 'Hacker' })).status).toBe(401);

    const jordan = await loginAs(app, 'jordan');
    const del = await jordan.delete('/api/users/me').send({ password: 'definitely-the-wrong-one' });
    expect(del.status).toBe(400);
    expect(del.body.errors.password).toBeDefined();
    expect((await jordan.get('/api/users/me')).status).toBe(200); // still exists
  });
});
