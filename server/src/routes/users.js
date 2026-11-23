// Profile routes. FR-008 view · FR-009 update · FR-010 delete account · SR#3 transactions · SC#5 end sessions
const express = require('express');

const pool = require('../db/pool');
const { HttpError } = require('../middleware/errorHandler');
const { requireAuth, publicUser, USER_COLUMNS } = require('../middleware/auth');
const { verifyPassword } = require('../utils/password');
const { audit } = require('../utils/audit');
const { clean, requiredText, optionalText, throwIfErrors } = require('../utils/validate');

const router = express.Router();

// Everything the profile page needs in one response.
async function loadProfile(userId) {
  const [[user]] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [userId]);
  // FR-008: club affiliations (only approved orgs are shown)
  const [clubs] = await pool.query(
    `SELECT o.id, o.name FROM user_clubs uc JOIN organizations o ON o.id = uc.org_id
      WHERE uc.user_id = ? AND o.status = 'approved' ORDER BY o.name`,
    [userId]
  );
  // Orgs this user can manage (used for "post as" / "event for" pickers in Sprint 2)
  const [repOrgs] = await pool.query(
    `SELECT o.id, o.name FROM org_representatives r JOIN organizations o ON o.id = r.org_id
      WHERE r.user_id = ? AND o.status = 'approved' ORDER BY o.name`,
    [userId]
  );
  // The user's own listing requests and their status (FR-015/016 feedback)
  const [requests] = await pool.query(
    "SELECT id, name, status, created_at FROM organizations WHERE created_by = ? ORDER BY created_at DESC",
    [userId]
  );
  return {
    ...publicUser(user),
    clubs,
    repOrgs,
    requests: requests.map((r) => ({ id: r.id, name: r.name, status: r.status, createdAt: r.created_at })),
  };
}

// ---------------------------------------------------------------------
// GET /api/users/me   (signed in)   FR-008
// ---------------------------------------------------------------------
router.get('/me', requireAuth, async (req, res) => {
  res.json({ profile: await loadProfile(req.user.id) });
});

// ---------------------------------------------------------------------
// PUT /api/users/me   (signed in)   FR-009
// Body: { displayName, major, interests, clubIds: [orgId, ...] }
// ---------------------------------------------------------------------
router.put('/me', requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const displayName = clean(body.displayName);
  const major = clean(body.major);
  const interests = clean(body.interests);
  const clubIds = Array.isArray(body.clubIds) ? [...new Set(body.clubIds.map(Number))] : [];

  const errors = {
    displayName: requiredText(displayName, 'Display name', 60),
    major: optionalText(major, 'Major', 100),
    interests: optionalText(interests, 'Interests', 500),
    clubIds: clubIds.some((id) => !Number.isInteger(id) || id <= 0) ? 'Invalid club selection.' : null,
  };
  throwIfErrors(errors);

  // Clubs must be real, approved organizations
  if (clubIds.length > 0) {
    const [found] = await pool.query("SELECT id FROM organizations WHERE status = 'approved' AND id IN (?)", [clubIds]);
    if (found.length !== clubIds.length) throwIfErrors({ clubIds: 'One or more selected clubs are not available.' });
  }

  // SR#3: profile fields and club list are saved together, or not at all
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('UPDATE users SET display_name = ?, major = ?, interests = ? WHERE id = ?', [
      displayName,
      major || null,
      interests || null,
      req.user.id,
    ]);
    await conn.query('DELETE FROM user_clubs WHERE user_id = ?', [req.user.id]);
    if (clubIds.length > 0) {
      // Bulk insert: [[userId, orgId], [userId, orgId], ...] becomes VALUES (?, ?), (?, ?)
      await conn.query('INSERT INTO user_clubs (user_id, org_id) VALUES ?', [clubIds.map((orgId) => [req.user.id, orgId])]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  res.json({ profile: await loadProfile(req.user.id) });
});

// ---------------------------------------------------------------------
// DELETE /api/users/me   (signed in + password re-entered)   FR-010, SC#5, SYS#3
// Body: { password }
// The password check proves it's really the owner (e.g. not someone at an unlocked laptop).
// ---------------------------------------------------------------------
router.delete('/me', requireAuth, async (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!password || !(await verifyPassword(row.password_hash, password))) {
    throw new HttpError(400, 'Please fix the highlighted fields.', { password: 'Password is incorrect.' });
  }

  // Foreign keys do the cleanup (schema.sql): tokens, clubs, rep links, and personal posts are
  // CASCADE-deleted; orgs they requested and events they created are kept but unlinked (SET NULL).
  await pool.query('DELETE FROM users WHERE id = ?', [req.user.id]);
  await audit({ actorId: req.user.id, action: 'account.delete', objectType: 'user', objectId: req.user.id });

  // End this session now. Any OTHER sessions stop working too, because requireAuth
  // can no longer find the user (SC#5).
  await new Promise((resolve) => req.session.destroy(() => resolve()));
  res.clearCookie('cf.sid');
  res.status(204).end();
});

module.exports = router;
