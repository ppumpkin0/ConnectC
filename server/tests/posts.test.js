// Community post API tests (SQ#5). FR-021..FR-027
const request = require('supertest');
const app = require('../src/app');
const { closeApp, loginAs } = require('./helpers');

afterAll(() => closeApp(app));

describe('posts', () => {
  test('happy path: create (as org rep) → appears first in feed → edit → delete  [FR-021, FR-022, FR-023, FR-025, FR-026]', async () => {
    const rep = await loginAs(app, 'rep');
    const created = await rep.post('/api/posts').send({ body: 'Free pizza at hack night!', category: 'Announcement', orgId: 1 });
    expect(created.status).toBe(201);
    expect(created.body.post.org.name).toBe('Tiger Coders');
    const id = created.body.post.id;

    const feed = await request(app).get('/api/posts');
    expect(feed.body.posts[0].id).toBe(id); // newest first
    const byOrg = await request(app).get('/api/posts').query({ orgId: 1 });
    expect(byOrg.body.posts.every((p) => p.org?.id === 1)).toBe(true);

    const edited = await rep.put(`/api/posts/${id}`).send({ body: 'Free pizza AND drinks!', category: 'Announcement' });
    expect(edited.status).toBe(200);
    expect(edited.body.post.body).toBe('Free pizza AND drinks!');

    expect((await rep.delete(`/api/posts/${id}`)).status).toBe(204);
    expect((await request(app).get(`/api/posts/${id}`)).status).toBe(404);
  });

  test('rejection: blank post is refused with field errors; non-author cannot edit; cannot post for an org you don’t represent  [FR-027, FR-025, FR-021]', async () => {
    const sam = await loginAs(app, 'sam');
    const blank = await sam.post('/api/posts').send({ body: '   ', category: '' });
    expect(blank.status).toBe(400);
    expect(Object.keys(blank.body.errors).sort()).toEqual(['body', 'category']);

    // Seed post 1 belongs to the rep (Tiger Coders)
    expect((await sam.put('/api/posts/1').send({ body: 'hacked', category: 'General' })).status).toBe(403);
    expect((await sam.delete('/api/posts/1')).status).toBe(403);
    expect((await sam.post('/api/posts').send({ body: 'hi', category: 'General', orgId: 1 })).status).toBe(403);
  });
});
