// Organization directory routes.
// FR-012 search · FR-013 filter · FR-014 details · FR-015 request listing · FR-017 update
// FR-018 permissions · FR-019 delete · FR-020 browse A-Z · PR#4 pagination
const express = require('express');

const pool = require('../db/pool');
const { HttpError } = require('../middleware/errorHandler');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { canManageOrg } = require('../utils/permissions');
const { audit } = require('../utils/audit');
const { ORG_CATEGORIES, PAGE_SIZE } = require('../utils/constants');
const {
  clean, normalizeEmail, requiredText, optionalText, throwIfErrors, parseId, parsePage, escapeLike, ANY_EMAIL,
} = require('../utils/validate');

const router = express.Router();

// DB row → JSON for the client
function toOrg(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    contactEmail: row.contact_email,
    meetingInfo: row.meeting_info,
    status: row.status,
    createdAt: row.created_at,
  };
}

// Shared validation for create (FR-015) and update (FR-017)
function validateOrgBody(body = {}) {
  const org = {
    name: clean(body.name),
    category: clean(body.category),
    description: clean(body.description),
    contactEmail: normalizeEmail(body.contactEmail),
    meetingInfo: clean(body.meetingInfo),
  };
  throwIfErrors({
    name: requiredText(org.name, 'Name', 120),
    category: !org.category ? 'Category is required.' : !ORG_CATEGORIES.includes(org.category) ? 'Choose a category from the list.' : null,
    description: requiredText(org.description, 'Description', 2000),
    contactEmail: !org.contactEmail ? 'Contact email is required.' : !ANY_EMAIL.test(org.contactEmail) ? 'Enter a valid email address.' : null,
    meetingInfo: optionalText(org.meetingInfo, 'Meeting info', 300),
  });
  return org;
}

const duplicateName = () => new HttpError(409, 'Please fix the highlighted fields.', { name: 'An organization with this name already exists.' });

// ---------------------------------------------------------------------
// GET /api/orgs/categories   (public)   FR-013 filter options
// (Declared before "/:id" so "categories" isn't treated as an id.)
// ---------------------------------------------------------------------
router.get('/categories', (req, res) => {
  res.json({ categories: ORG_CATEGORIES });
});

// ---------------------------------------------------------------------
// GET /api/orgs?q=&category=&page=   (public)   FR-012, FR-013, FR-020, PR#4
// Only APPROVED listings, alphabetical by name, 50 per page.
// ---------------------------------------------------------------------
router.get('/', async (req, res) => {
  const q = clean(req.query.q);
  const category = clean(req.query.category);
  const { page, limit, offset } = parsePage(req.query.page, PAGE_SIZE);

  // Build the WHERE clause from pieces. Values ALWAYS go in `params`, never into the SQL text (SC#8).
  const where = ["status = 'approved'"];
  const params = [];
  if (q) {
    // FR-012: search by name, category, or keyword in the description
    const like = `%${escapeLike(q)}%`;
    where.push('(name LIKE ? OR category LIKE ? OR description LIKE ?)');
    params.push(like, like, like);
  }
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM organizations WHERE ${whereSql}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM organizations WHERE ${whereSql} ORDER BY name ASC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({ orgs: rows.map(toOrg), page, totalPages: Math.max(1, Math.ceil(total / limit)), total });
});

// ---------------------------------------------------------------------
// GET /api/orgs/:id   (public; pending/rejected only visible to admin or requester)   FR-014
// ---------------------------------------------------------------------
router.get('/:id', optionalAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const [[row]] = await pool.query('SELECT * FROM organizations WHERE id = ?', [id]);
  const isAdmin = req.user?.role === 'admin';
  const isRequester = row && req.user && row.created_by === req.user.id;
  if (!row || (row.status !== 'approved' && !isAdmin && !isRequester)) {
    throw new HttpError(404, 'Organization not found.');
  }
  res.json({
    org: toOrg(row),
    // Tells React whether to show Edit/Delete. The server re-checks on every PUT/DELETE anyway.
    canEdit: await canManageOrg(req.user, id),
  });
});

// ---------------------------------------------------------------------
// POST /api/orgs   (signed in)   FR-015 request a listing
// Starts as 'pending'; an admin must approve it (FR-016) before it appears in the directory.
// ---------------------------------------------------------------------
router.post('/', requireAuth, async (req, res) => {
  const org = validateOrgBody(req.body);
  let result;
  try {
    [result] = await pool.query(
      `INSERT INTO organizations (name, category, description, contact_email, meeting_info, status, created_by)
       VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
      [org.name, org.category, org.description, org.contactEmail, org.meetingInfo || null, req.user.id]
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw duplicateName();
    throw err;
  }
  await audit({ actorId: req.user.id, action: 'org.request', objectType: 'organization', objectId: result.insertId });
  const [[row]] = await pool.query('SELECT * FROM organizations WHERE id = ?', [result.insertId]);
  res.status(201).json({ org: toOrg(row) });
});

// ---------------------------------------------------------------------
// PUT /api/orgs/:id   (authorized rep or admin)   FR-017, FR-018
// ---------------------------------------------------------------------
router.put('/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const [[existing]] = await pool.query('SELECT id FROM organizations WHERE id = ?', [id]);
  if (!existing) throw new HttpError(404, 'Organization not found.');
  // FR-018: reject anyone who is neither a rep of THIS org nor an admin, without changing data
  if (!(await canManageOrg(req.user, id))) {
    await audit({ actorId: req.user.id, action: 'org.update', objectType: 'organization', objectId: id, outcome: 'failure' });
    throw new HttpError(403, 'Only this organization’s representatives or an admin can edit it.');
  }

  const org = validateOrgBody(req.body);
  try {
    await pool.query(
      'UPDATE organizations SET name = ?, category = ?, description = ?, contact_email = ?, meeting_info = ? WHERE id = ?',
      [org.name, org.category, org.description, org.contactEmail, org.meetingInfo || null, id]
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw duplicateName();
    throw err;
  }
  await audit({ actorId: req.user.id, action: 'org.update', objectType: 'organization', objectId: id });
  const [[row]] = await pool.query('SELECT * FROM organizations WHERE id = ?', [id]);
  res.json({ org: toOrg(row) });
});

// ---------------------------------------------------------------------
// DELETE /api/orgs/:id   (authorized rep or admin)   FR-019, FR-018
// The React page asks for confirmation first (SR#2). Rep links, clubs, and the org's posts and
// events are removed by ON DELETE CASCADE in the schema.
// ---------------------------------------------------------------------
router.delete('/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const [[existing]] = await pool.query('SELECT id FROM organizations WHERE id = ?', [id]);
  if (!existing) throw new HttpError(404, 'Organization not found.');
  if (!(await canManageOrg(req.user, id))) {
    await audit({ actorId: req.user.id, action: 'org.delete', objectType: 'organization', objectId: id, outcome: 'failure' });
    throw new HttpError(403, 'Only this organization’s representatives or an admin can delete it.');
  }
  await pool.query('DELETE FROM organizations WHERE id = ?', [id]);
  await audit({ actorId: req.user.id, action: 'org.delete', objectType: 'organization', objectId: id });
  res.status(204).end();
});

module.exports = router;
