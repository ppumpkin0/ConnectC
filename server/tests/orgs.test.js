// Organization directory API tests (SQ#5). FR-012..FR-020
const request = require('supertest');
const app = require('../src/app');
const { closeApp, loginAs } = require('./helpers');

afterAll(() => closeApp(app));

describe('organizations', () => {
  test('happy path: search approved orgs A-Z, and a rep edits their own org  [FR-012, FR-013, FR-020, FR-017]', async () => {
    const all = await request(app).get('/api/orgs');
    expect(all.status).toBe(200);
    const names = all.body.orgs.map((o) => o.name);
    expect(names).not.toContain('Robotics Club'); // seed org 16 is pending, so it's NOT listed
    expect(all.body.orgs.every((o) => o.status === 'approved')).toBe(true);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b))); // alphabetical

    const search = await request(app).get('/api/orgs').query({ q: 'chess' });
    expect(search.body.orgs.map((o) => o.name)).toEqual(['Towson Chess Society']);
    const filter = await request(app).get('/api/orgs').query({ category: 'Cultural' });
    expect(filter.body.orgs.every((o) => o.category === 'Cultural')).toBe(true);

    const rep = await loginAs(app, 'rep');
    const res = await rep.put('/api/orgs/2').send({
      name: 'Towson Chess Society',
      category: 'Recreation',
      description: 'Updated description.',
      contactEmail: 'chess@campusfinder.example',
      meetingInfo: 'Thursdays 8:00 PM',
    });
    expect(res.status).toBe(200);
    expect(res.body.org.meetingInfo).toBe('Thursdays 8:00 PM');
  });

  test('rejection: non-rep cannot edit or delete; invalid request names the fields  [FR-018, FR-015]', async () => {
    const sam = await loginAs(app, 'sam');
    const body = { name: 'Hijacked', category: 'Academic', description: 'x', contactEmail: 'a@b.co' };
    expect((await sam.put('/api/orgs/1').send(body)).status).toBe(403);
    expect((await sam.delete('/api/orgs/1')).status).toBe(403);
    // Data unchanged
    expect((await request(app).get('/api/orgs/1')).body.org.name).toBe('Tiger Coders');

    const bad = await sam.post('/api/orgs').send({ name: '', category: 'Nope', description: '', contactEmail: 'not-an-email' });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.errors).sort()).toEqual(['category', 'contactEmail', 'description', 'name']);
  });
});
