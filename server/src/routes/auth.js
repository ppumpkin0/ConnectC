// Auth routes: register, verify email, login, logout, current user.
// FR-001 register · FR-002 validation · FR-003 email verification · FR-004 login
// FR-005 generic invalid-login error · FR-006 logout · SC#2 Argon2id · SC#3 length · SC#5 sessions · SC#6 tokens
const crypto = require('crypto');
const express = require('express');

const pool = require('../db/pool');
const config = require('../config');
const { HttpError } = require('../middleware/errorHandler');
const { requireAuth, publicUser, USER_COLUMNS } = require('../middleware/auth');
const { hashPassword, verifyPassword, validatePassword } = require('../utils/password');
const { sendVerificationEmail } = require('../utils/mailer');
const { audit } = require('../utils/audit');
const { clean, normalizeEmail, requiredText, throwIfErrors, TOWSON_EMAIL } = require('../utils/validate');

const router = express.Router();

const VERIFY_TOKEN_HOURS = 24; // SC#6
const INVALID_LOGIN = 'Incorrect email or password.'; // FR-005: same message whichever one was wrong

// SHA-256 of a token. We store only this, so a leaked DB doesn't leak working links (SC#6).
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

// express-session's regenerate/destroy use callbacks; wrap them so we can `await` them.
const regenerateSession = (req) => new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
const destroySession = (req) => new Promise((resolve, reject) => req.session.destroy((e) => (e ? reject(e) : resolve())));

// ---------------------------------------------------------------------
// POST /api/auth/register   (public)   FR-001, FR-002, FR-003
// Body: { displayName, email, password }
// ---------------------------------------------------------------------
router.post('/register', async (req, res) => {
  const body = req.body ?? {};
  const displayName = clean(body.displayName);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : ''; // NOT trimmed: spaces are allowed (SC#3)

  // FR-002: reject missing fields and non-Towson emails, naming each field
  throwIfErrors({
    displayName: requiredText(displayName, 'Display name', 60),
    email: !email ? 'Email is required.' : !TOWSON_EMAIL.test(email) ? 'Use your Towson email (@students.towson.edu or @towson.edu).' : null,
    password: validatePassword(password),
  });

  // FR-002: reject an email that already has an account
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    throw new HttpError(409, 'Please fix the highlighted fields.', { email: 'An account with this email already exists. Try logging in.' });
  }

  const passwordHash = await hashPassword(password); // SC#2
  const token = crypto.randomBytes(32).toString('hex'); // 256 random bits: impossible to guess

  // SR#3: the user row and its token are created together, or not at all (a transaction).
  const conn = await pool.getConnection();
  let userId;
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO users (display_name, email, password_hash, role, status) VALUES (?, ?, ?, 'student', 'pending')",
      [displayName, email, passwordHash]
    );
    userId = result.insertId;
    await conn.query(
      "INSERT INTO email_tokens (user_id, type, token_hash, expires_at) VALUES (?, 'verify', ?, UTC_TIMESTAMP() + INTERVAL ? HOUR)",
      [userId, sha256(token), VERIFY_TOKEN_HOURS]
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    // Two people registering the same email at the same instant: the UNIQUE key catches it.
    if (err.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'Please fix the highlighted fields.', { email: 'An account with this email already exists. Try logging in.' });
    }
    throw err;
  } finally {
    conn.release();
  }

  // FR-003 (prototype mode): the link is printed to the server console instead of emailed.
  await sendVerificationEmail(email, `${config.clientUrl}/verify?token=${token}`);
  await audit({ actorId: userId, action: 'register', objectType: 'user', objectId: userId });

  res.status(201).json({ message: 'Account created. Check your email for a verification link to activate it.' });
});

// ---------------------------------------------------------------------
// POST /api/auth/verify   (public)   FR-003, SC#6
// Body: { token }
// POST rather than GET: email scanners and link previewers "click" GET links automatically,
// which would use up the one-time token before the real person opens it.
// ---------------------------------------------------------------------
router.post('/verify', async (req, res) => {
  const token = clean(req.body?.token);
  const invalid = new HttpError(400, 'This verification link is invalid or has expired.');
  if (!/^[a-f0-9]{64}$/.test(token)) throw invalid;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // FOR UPDATE locks the row, so two clicks at the same moment can't both use the token.
    const [rows] = await conn.query(
      `SELECT id, user_id FROM email_tokens
        WHERE token_hash = ? AND type = 'verify' AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()
        FOR UPDATE`,
      [sha256(token)]
    );
    const row = rows[0];
    if (!row) {
      await conn.rollback();
      throw invalid;
    }
    await conn.query('UPDATE email_tokens SET used_at = UTC_TIMESTAMP() WHERE id = ?', [row.id]); // single use
    await conn.query("UPDATE users SET status = 'active' WHERE id = ? AND status = 'pending'", [row.user_id]);
    await conn.commit();
  } catch (err) {
    if (err !== invalid) await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }

  res.json({ message: 'Your email is verified. You can now log in.' });
});

// ---------------------------------------------------------------------
// POST /api/auth/login   (public)   FR-004, FR-005, SC#5
// Body: { email, password }
// ---------------------------------------------------------------------
// A real Argon2id hash of a random string, used when the email doesn't exist. Verifying against it
// takes the same time as a real check, so response time doesn't reveal which emails have accounts.
let dummyHashPromise;
const getDummyHash = () => (dummyHashPromise ??= hashPassword(crypto.randomBytes(16).toString('hex')));

router.post('/login', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  throwIfErrors({
    email: email ? null : 'Email is required.',
    password: password ? null : 'Password is required.',
  });

  const [rows] = await pool.query('SELECT id, password_hash, status FROM users WHERE email = ?', [email]);
  const user = rows[0];
  const passwordOk = await verifyPassword(user ? user.password_hash : await getDummyHash(), password);

  // FR-005: wrong email and wrong password get the exact same response.
  if (!user || !passwordOk) {
    await audit({ actorId: user?.id ?? null, action: 'login', objectType: 'user', objectId: user?.id ?? null, outcome: 'failure' });
    throw new HttpError(401, INVALID_LOGIN);
  }

  // The password was correct, so it's safe to explain account-status problems.
  if (user.status === 'pending') {
    throw new HttpError(403, 'Please verify your email first. Check your inbox for the verification link.');
  }
  if (user.status !== 'active') {
    throw new HttpError(403, 'This account is not available. Contact support if you think this is a mistake.');
  }

  // New session ID at login prevents "session fixation" (an attacker planting a known session ID before login).
  await regenerateSession(req);
  req.session.userId = user.id;

  await audit({ actorId: user.id, action: 'login', objectType: 'user', objectId: user.id });

  const [[fullUser]] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [user.id]);
  res.json({ user: publicUser(fullUser) });
});

// ---------------------------------------------------------------------
// POST /api/auth/logout   (signed in)   FR-006
// ---------------------------------------------------------------------
router.post('/logout', requireAuth, async (req, res) => {
  await audit({ actorId: req.user.id, action: 'logout', objectType: 'user', objectId: req.user.id });
  await destroySession(req); // deletes the row from the sessions table
  res.clearCookie('cf.sid');
  res.status(204).end();
});

// ---------------------------------------------------------------------
// GET /api/auth/me   (public)   tells React who is logged in (or null)
// ---------------------------------------------------------------------
router.get('/me', async (req, res) => {
  if (!req.session?.userId) return res.json({ user: null });
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [req.session.userId]);
  const user = rows[0];
  if (!user || user.status !== 'active') return res.json({ user: null });
  res.json({ user: publicUser(user) });
});

module.exports = router;
