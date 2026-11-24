// Campus event API tests (SQ#5). FR-030..FR-037
const request = require('supertest');
const app = require('../src/app');
const { closeApp, loginAs } = require('./helpers');

afterAll(() => closeApp(app));

const inDays = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();

describe('events', () => {
  test('happy path: create → listed chronologically → update → cancel (soft delete)  [FR-030, FR-031, FR-032, FR-034, FR-035]', async () => {
    const rep = await loginAs(app, 'rep');
    const created = await rep.post('/api/events').send({
      title: 'Intro to Git Workshop',
      category: 'Academic',
      startsAt: inDays(3),
      location: 'YR 104',
      description: 'Learn branches and pull requests.',
      orgId: 1,
    });
    expect(created.status).toBe(201);
    const id = created.body.event.id;

    const list = await request(app).get('/api/events');
    const starts = list.body.events.map((e) => new Date(e.startsAt).getTime());
    expect(starts).toEqual([...starts].sort((a, b) => a - b)); // chronological
    expect(list.body.events.map((e) => e.id)).toContain(id);

    // Date-range filter: only events in the next 2.5–3.5 days
    const ranged = await request(app).get('/api/events').query({ from: inDays(2.5), to: inDays(3.5) });
    expect(ranged.body.events.map((e) => e.id)).toEqual([id]);

    const updated = await rep.put(`/api/events/${id}`).send({ ...created.body.event, startsAt: inDays(4), location: 'YR 201' });
    expect(updated.status).toBe(200);
    expect(updated.body.event.location).toBe('YR 201');

    const cancelled = await rep.post(`/api/events/${id}/cancel`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.event.status).toBe('cancelled');
    // Gone from the upcoming list, but the detail page still works and says cancelled
    expect((await request(app).get('/api/events')).body.events.map((e) => e.id)).not.toContain(id);
    expect((await request(app).get(`/api/events/${id}`)).body.event.status).toBe('cancelled');
  });

  test('rejection: past start time and missing fields are refused; non-creator cannot cancel  [FR-036, FR-037]', async () => {
    const sam = await loginAs(app, 'sam');
    const past = await sam.post('/api/events').send({
      title: 'Time travel meetup',
      category: 'Social',
      startsAt: inDays(-1),
      location: 'Union',
      description: 'Too late.',
    });
    expect(past.status).toBe(400);
    expect(past.body.errors.startsAt).toMatch(/future/);

    const missing = await sam.post('/api/events').send({ title: '', startsAt: 'not-a-date' });
    expect(missing.status).toBe(400);
    expect(Object.keys(missing.body.errors).sort()).toEqual(['category', 'description', 'location', 'startsAt', 'title']);

    // Seed event 1 was created by the rep for Tiger Coders
    expect((await sam.post('/api/events/1/cancel')).status).toBe(403);
    expect((await request(app).get('/api/events/1')).body.event.status).toBe('active');
  });
});
