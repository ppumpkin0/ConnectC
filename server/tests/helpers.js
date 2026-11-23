// Shared test helpers.
const request = require('supertest');
const pool = require('../src/db/pool');

// Seed accounts (server/db/seed.sql). All use the same demo password.
const SEED_PASSWORD = 'towson-demo-password';
const USERS = {
  admin: 'cf.admin@towson.edu',
  rep: 'cf.rep@students.towson.edu', // rep of org 1 (Tiger Coders) and org 2 (Chess Society)
  sam: 'cf.sam@students.towson.edu',
  jordan: 'cf.jordan@students.towson.edu',
};

// Returns a Supertest "agent" (keeps cookies, like a browser) that is logged in as the given seed user.
async function loginAs(app, who) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email: USERS[who], password: SEED_PASSWORD });
  if (res.status !== 200) throw new Error(`login as ${who} failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

// Close the DB pool and session store after a test file finishes, so Jest can exit cleanly.
async function closeApp(app) {
  await app.locals.sessionStore.close();
  await pool.end().catch(() => {});
}

module.exports = { closeApp, loginAs, USERS, SEED_PASSWORD };
