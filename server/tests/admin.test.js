// Admin review API tests (SQ#5). FR-015, FR-016
const request = require('supertest');
const app = require('../src/app');
const { closeApp, loginAs } = require('./helpers');

afterAll(() => closeApp(app));

describe('admin org review', () => {
  test('happy path: student requests a listing → admin approves → it is listed and the requester is its rep  [FR-015, FR-016]', async () => {
    const sam = await loginAs(app, 'sam');
    const created = await sam.post('/api/orgs').send({
      name: 'Board Game Guild',
      category: 'Recreation',
      description: 'Weekly board game nights.',
      contactEmail: 'boardgames@campusfinder.example',
    });
    expect(created.status).toBe(201);
    expect(created.body.org.status).toBe('pending');
    const id = created.body.org.id;

    // Not visible to the public while pending
    expect((await request(app).get(`/api/orgs/${id}`)).status).toBe(404);

    const admin = await loginAs(app, 'admin');
    const pending = await admin.get('/api/admin/orgs/pending');
    expect(pending.body.requests.map((r) => r.id)).toContain(id);

    const decision = await admin.post(`/api/admin/orgs/${id}/decision`).send({ decision: 'approve' });
    expect(decision.status).toBe(200);

    expect((await request(app).get(`/api/orgs/${id}`)).status).toBe(200);
    // The requester can now edit it (they were made a rep)
    expect((await sam.get(`/api/orgs/${id}`)).body.canEdit).toBe(true);

    // Can't decide twice
    expect((await admin.post(`/api/admin/orgs/${id}/decision`).send({ decision: 'reject' })).status).toBe(409);
  });

  test('rejection: a student cannot see or decide requests  [SC#4]', async () => {
    const sam = await loginAs(app, 'sam');
    expect((await sam.get('/api/admin/orgs/pending')).status).toBe(403);
    expect((await sam.post('/api/admin/orgs/16/decision').send({ decision: 'approve' })).status).toBe(403);
    expect((await request(app).get('/api/admin/orgs/pending')).status).toBe(401);
  });
});
