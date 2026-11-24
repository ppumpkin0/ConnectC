// Authentication and authorization middleware (SC#4).
//
// Middleware = a function that runs BEFORE the route handler. It can let the request
// continue (next()) or stop it with an error. Put on a route like:
//   router.put('/me', requireAuth, handler)              // must be logged in
//   router.get('/pending', requireAuth, requireRole('admin'), handler)
const pool = require('../db/pool');
const { HttpError } = require('./errorHandler');

// Columns safe to load for the logged-in user. Never select password_hash here.
const USER_COLUMNS = 'id, display_name, email, role, status, major, interests, created_at';

// Turns a DB row into the JSON shape the client sees (camelCase, no secrets).
function publicUser(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    role: row.role,
    major: row.major,
    interests: row.interests,
    createdAt: row.created_at,
  };
}

// Loads the session's user from the DB. Returns null if not logged in or no longer active.
async function loadSessionUser(req) {
  const userId = req.session?.userId;
  if (!userId) return null;
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [userId]);
  const user = rows[0];
  // Account deleted or suspended since this session started: the session no longer counts (SC#4, SC#5).
  if (!user || user.status !== 'active') return null;
  return user;
}

// Requires a logged-in, ACTIVE user. Re-checks the database on every request instead of trusting
// the session alone, so a deleted or suspended account is locked out immediately, even in
// other browsers where it's still "logged in".
async function requireAuth(req, res, next) {
  const user = await loadSessionUser(req);
  if (!user) {
    if (req.session?.userId) req.session.userId = undefined; // drop the stale login
    throw new HttpError(401, 'Please log in to continue.');
  }
  req.user = user; // later middleware and handlers can use req.user
  next();
}

// Like requireAuth, but doesn't reject anonymous visitors. Sets req.user when someone is logged in.
// Used on public pages that show extra controls to the right people (e.g. an "Edit" button).
async function optionalAuth(req, res, next) {
  req.user = await loadSessionUser(req);
  next();
}

// Requires one of the given roles. Must come AFTER requireAuth.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new HttpError(403, 'You do not have permission to do that.');
    }
    next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole, publicUser, USER_COLUMNS };
