// Community post routes.
// FR-021 create · FR-022 feed newest first · FR-023 filter by category/org · FR-024 details
// FR-025 update (author or org rep only) · FR-026 delete · FR-027 validation · PR#4 pagination
const express = require('express');

const pool = require('../db/pool');
const { HttpError } = require('../middleware/errorHandler');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { getRepOrgIds, canEditPostSync } = require('../utils/permissions');
const { audit } = require('../utils/audit');
const { POST_CATEGORIES, PAGE_SIZE } = require('../utils/constants');
const { clean, throwIfErrors, parseId, parsePage, optionalId } = require('../utils/validate');

const router = express.Router();
const MAX_BODY = 2000;

// One SELECT used by the feed and the detail page: the post plus its author's name and org's name.
const SELECT_POST = `
  SELECT p.*, u.display_name AS author_name, o.name AS org_name
    FROM posts p
    JOIN users u ON u.id = p.author_id
    LEFT JOIN organizations o ON o.id = p.org_id`;

function toPost(row, user, repOrgIds) {
  return {
    id: row.id,
    body: row.body,
    category: row.category,
    author: { id: row.author_id, name: row.author_name },
    org: row.org_id ? { id: row.org_id, name: row.org_name } : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    canEdit: canEditPostSync(user, row, repOrgIds), // controls the Edit/Delete buttons in React
  };
}

// FR-027: reject blank text or a missing category, naming the field to fix
function validatePostBody(body = {}) {
  const post = { body: clean(body.body), category: clean(body.category) };
  throwIfErrors({
    body: !post.body ? 'Post text can’t be blank.' : post.body.length > MAX_BODY ? `Posts are limited to ${MAX_BODY} characters.` : null,
    category: !post.category ? 'Choose a category.' : !POST_CATEGORIES.includes(post.category) ? 'Choose a category from the list.' : null,
  });
  return post;
}

async function loadPost(id) {
  const [[row]] = await pool.query(`${SELECT_POST} WHERE p.id = ?`, [id]);
  if (!row) throw new HttpError(404, 'Post not found.');
  return row;
}

// ---------------------------------------------------------------------
// GET /api/posts/categories   (public)
// ---------------------------------------------------------------------
router.get('/categories', (req, res) => {
  res.json({ categories: POST_CATEGORIES });
});

// ---------------------------------------------------------------------
// GET /api/posts?category=&orgId=&page=   (public)   FR-022, FR-023, PR#4
// ---------------------------------------------------------------------
router.get('/', optionalAuth, async (req, res) => {
  const category = clean(req.query.category);
  const orgId = optionalId(req.query.orgId);
  if (Number.isNaN(orgId)) throw new HttpError(400, 'Invalid organization filter.');
  const { page, limit, offset } = parsePage(req.query.page, PAGE_SIZE);

  const where = ['1 = 1'];
  const params = [];
  if (category) {
    where.push('p.category = ?');
    params.push(category);
  }
  if (orgId) {
    where.push('p.org_id = ?');
    params.push(orgId);
  }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM posts p WHERE ${whereSql}`, params);
  // FR-022: newest first. id DESC breaks ties between posts created in the same second.
  const [rows] = await pool.query(`${SELECT_POST} WHERE ${whereSql} ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    offset,
  ]);

  const repOrgIds = await getRepOrgIds(req.user?.id);
  res.json({
    posts: rows.map((r) => toPost(r, req.user, repOrgIds)),
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
});

// ---------------------------------------------------------------------
// GET /api/posts/:id   (public)   FR-024
// ---------------------------------------------------------------------
router.get('/:id', optionalAuth, async (req, res) => {
  const row = await loadPost(parseId(req.params.id));
  res.json({ post: toPost(row, req.user, await getRepOrgIds(req.user?.id)) });
});

// ---------------------------------------------------------------------
// POST /api/posts   (signed in)   FR-021, FR-027
// Body: { body, category, orgId? }. orgId must be an approved org the author represents.
// ---------------------------------------------------------------------
router.post('/', requireAuth, async (req, res) => {
  const post = validatePostBody(req.body);
  const orgId = optionalId(req.body?.orgId);
  if (Number.isNaN(orgId)) throwIfErrors({ orgId: 'Invalid organization.' });

  const repOrgIds = await getRepOrgIds(req.user.id);
  if (orgId) {
    const [[org]] = await pool.query("SELECT id FROM organizations WHERE id = ? AND status = 'approved'", [orgId]);
    if (!org || !repOrgIds.has(orgId)) {
      throw new HttpError(403, 'You can only post for organizations you represent.', { orgId: 'You don’t represent this organization.' });
    }
  }

  const [result] = await pool.query('INSERT INTO posts (author_id, org_id, category, body) VALUES (?, ?, ?, ?)', [
    req.user.id,
    orgId,
    post.category,
    post.body,
  ]);
  // Sprint 3 hook: FR-041 notifications to the org's followers will be created here.
  const row = await loadPost(result.insertId);
  res.status(201).json({ post: toPost(row, req.user, repOrgIds) });
});

// ---------------------------------------------------------------------
// PUT /api/posts/:id   (author or rep of the post's org)   FR-025, FR-027
// Body: { body, category }. The author and org stay the same.
// ---------------------------------------------------------------------
router.put('/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await loadPost(id);
  const repOrgIds = await getRepOrgIds(req.user.id);
  if (!canEditPostSync(req.user, existing, repOrgIds)) {
    throw new HttpError(403, 'Only the author or an organization representative can edit this post.');
  }
  const post = validatePostBody(req.body);
  await pool.query('UPDATE posts SET body = ?, category = ? WHERE id = ?', [post.body, post.category, id]);
  res.json({ post: toPost(await loadPost(id), req.user, repOrgIds) });
});

// ---------------------------------------------------------------------
// DELETE /api/posts/:id   (author or rep of the post's org)   FR-026
// ---------------------------------------------------------------------
router.delete('/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await loadPost(id);
  if (!canEditPostSync(req.user, existing, await getRepOrgIds(req.user.id))) {
    await audit({ actorId: req.user.id, action: 'post.delete', objectType: 'post', objectId: id, outcome: 'failure' });
    throw new HttpError(403, 'Only the author or an organization representative can delete this post.');
  }
  await pool.query('DELETE FROM posts WHERE id = ?', [id]);
  await audit({ actorId: req.user.id, action: 'post.delete', objectType: 'post', objectId: id });
  res.status(204).end();
});

module.exports = router;
