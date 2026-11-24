// Builds and exports the Express app WITHOUT starting it.
// index.js calls listen(). Tests import this file directly with Supertest, so no port is opened.
//
// Request flow: browser → React fetch('/api/...') → Express → middleware → route → SQL → JSON response
const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);

const config = require('./config');
const pool = require('./db/pool');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// Behind a cloud host's HTTPS proxy, trust it so secure cookies work (SC#1).
if (config.isProduction) app.set('trust proxy', 1);

// Parse JSON request bodies. The size limit protects against huge payloads.
app.use(express.json({ limit: '100kb' }));

// --- Sessions (SC#5) ---
// The browser only receives a random session ID in an httpOnly cookie. The session data itself
// (who is logged in) lives in the MySQL `sessions` table, which the store creates automatically.
const sessionStore = new MySQLStore({ createDatabaseTable: true, clearExpired: true }, pool);

app.use(
  session({
    name: 'cf.sid',
    secret: config.session.secret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false, // no session row until someone actually logs in
    rolling: true, // every request resets the 30-minute timer, so this is an IDLE timeout
    cookie: {
      maxAge: config.session.idleMs,
      httpOnly: true, // JavaScript in the page can't read the cookie (limits XSS damage)
      sameSite: 'lax', // basic CSRF protection: cookie not sent on cross-site POSTs
      secure: config.isProduction, // HTTPS-only cookie in production (SC#1)
    },
  })
);

// --- Routes ---
// Health check: confirms the API is up and can reach MySQL. Useful for deploy checks (SYS#5).
app.get('/api/health', async (req, res) => {
  let db = false;
  try {
    await pool.query('SELECT 1');
    db = true;
  } catch {
    db = false;
  }
  res.status(db ? 200 : 503).json({ ok: db, db });
});

// Feature routers: one file per feature (see server/src/routes/)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/orgs', require('./routes/orgs'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/events', require('./routes/events'));

// Unknown /api paths get a JSON 404 instead of an HTML page.
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// --- Production: serve the built React app from the same server (one deploy, no CORS) ---
if (config.isProduction) {
  const distDir = path.join(__dirname, '..', '..', 'client', 'dist');
  app.use(express.static(distDir));
  // Any non-API path returns index.html so React Router can handle it.
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.use(errorHandler);

// Exported so tests can close the store and pool when they finish.
app.locals.sessionStore = sessionStore;

module.exports = app;
