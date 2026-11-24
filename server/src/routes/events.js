// Campus event routes.
// FR-030 create · FR-031 upcoming list (chronological, not cancelled) · FR-032 filter by date range/category
// FR-033 details · FR-034 update · FR-035 cancel (soft delete) · FR-036 validation · FR-037 permissions
//
// Times: the browser sends ISO 8601 instants in UTC (e.g. "2026-12-01T23:00:00.000Z"). The DB stores
// UTC (OR#9). The browser converts back to America/New_York for display.
const express = require('express');

const pool = require('../db/pool');
const { HttpError } = require('../middleware/errorHandler');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { getRepOrgIds, canEditEventSync } = require('../utils/permissions');
const { audit } = require('../utils/audit');
const { EVENT_CATEGORIES, PAGE_SIZE } = require('../utils/constants');
const { clean, requiredText, throwIfErrors, parseId, parsePage, optionalId } = require('../utils/validate');

const router = express.Router();

const SELECT_EVENT = `
  SELECT e.*, u.display_name AS creator_name, o.name AS org_name
    FROM events e
    LEFT JOIN users u ON u.id = e.creator_id
    LEFT JOIN organizations o ON o.id = e.org_id`;

function toEvent(row, user, repOrgIds) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    startsAt: row.starts_at, // mysql2 returns a JS Date → JSON as an ISO UTC string
    location: row.location,
    description: row.description,
    status: row.status,
    organizer: row.org_id ? { type: 'org', id: row.org_id, name: row.org_name } : { type: 'user', id: row.creator_id, name: row.creator_name || 'Former member' },
    canEdit: row.status === 'active' && canEditEventSync(user, row, repOrgIds),
  };
}

// Parses an ISO date-time string. Returns a Date, or null if missing/invalid.
function parseInstant(value) {
  if (typeof value !== 'string' || !value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// FR-036: reject missing fields or invalid date/time, naming each field
function validateEventBody(body = {}) {
  const event = {
    title: clean(body.title),
    category: clean(body.category),
    startsAt: parseInstant(body.startsAt),
    location: clean(body.location),
    description: clean(body.description),
  };
  throwIfErrors({
    title: requiredText(event.title, 'Title', 150),
    category: !event.category ? 'Choose a category.' : !EVENT_CATEGORIES.includes(event.category) ? 'Choose a category from the list.' : null,
    startsAt: !body.startsAt ? 'Start date and time are required.' : !event.startsAt ? 'Enter a valid date and time.' : null,
    location: requiredText(event.location, 'Location', 200),
    description: requiredText(event.description, 'Description', 2000),
  });
  return event;
}

async function loadEvent(id) {
  const [[row]] = await pool.query(`${SELECT_EVENT} WHERE e.id = ?`, [id]);
  if (!row) throw new HttpError(404, 'Event not found.');
  return row;
}

// ---------------------------------------------------------------------
// GET /api/events/categories   (public)
// ---------------------------------------------------------------------
router.get('/categories', (req, res) => {
  res.json({ categories: EVENT_CATEGORIES });
});

// ---------------------------------------------------------------------
// GET /api/events?category=&from=&to=&orgId=&page=   (public)   FR-031, FR-032, PR#4
// from/to are ISO instants (the browser converts "12/01/2026" in Towson time to UTC).
// ---------------------------------------------------------------------
router.get('/', optionalAuth, async (req, res) => {
  const category = clean(req.query.category);
  const from = req.query.from ? parseInstant(req.query.from) : null;
  const to = req.query.to ? parseInstant(req.query.to) : null;
  const orgId = optionalId(req.query.orgId);
  if ((req.query.from && !from) || (req.query.to && !to) || Number.isNaN(orgId)) {
    throw new HttpError(400, 'Invalid filter.');
  }
  const { page, limit, offset } = parsePage(req.query.page, PAGE_SIZE);

  // FR-031: upcoming and not cancelled
  const where = ["e.status = 'active'", 'e.starts_at >= UTC_TIMESTAMP()'];
  const params = [];
  if (category) {
    where.push('e.category = ?');
    params.push(category);
  }
  if (from) {
    where.push('e.starts_at >= ?');
    params.push(from);
  }
  if (to) {
    where.push('e.starts_at <= ?');
    params.push(to);
  }
  if (orgId) {
    where.push('e.org_id = ?');
    params.push(orgId);
  }
  const whereSql = where.join(' AND ');

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM events e WHERE ${whereSql}`, params);
  // FR-031: chronological by start time
  const [rows] = await pool.query(`${SELECT_EVENT} WHERE ${whereSql} ORDER BY e.starts_at ASC, e.id ASC LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    offset,
  ]);
  const repOrgIds = await getRepOrgIds(req.user?.id);
  res.json({
    events: rows.map((r) => toEvent(r, req.user, repOrgIds)),
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
});

// ---------------------------------------------------------------------
// GET /api/events/:id   (public)   FR-033 (cancelled events are still viewable, labeled cancelled)
// ---------------------------------------------------------------------
router.get('/:id', optionalAuth, async (req, res) => {
  const row = await loadEvent(parseId(req.params.id));
  res.json({ event: toEvent(row, req.user, await getRepOrgIds(req.user?.id)) });
});

// ---------------------------------------------------------------------
// POST /api/events   (signed in)   FR-030, FR-036
// Body: { title, category, startsAt, location, description, orgId? }
// ---------------------------------------------------------------------
router.post('/', requireAuth, async (req, res) => {
  const event = validateEventBody(req.body);
  // FR-036: a NEW event can't start in the past
  if (event.startsAt <= new Date()) {
    throwIfErrors({ startsAt: 'The start time must be in the future.' });
  }
  const orgId = optionalId(req.body?.orgId);
  if (Number.isNaN(orgId)) throwIfErrors({ orgId: 'Invalid organization.' });
  const repOrgIds = await getRepOrgIds(req.user.id);
  if (orgId) {
    const [[org]] = await pool.query("SELECT id FROM organizations WHERE id = ? AND status = 'approved'", [orgId]);
    if (!org || !repOrgIds.has(orgId)) {
      throw new HttpError(403, 'You can only create events for organizations you represent.', { orgId: 'You don’t represent this organization.' });
    }
  }

  const [result] = await pool.query(
    'INSERT INTO events (creator_id, org_id, title, category, starts_at, location, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.user.id, orgId, event.title, event.category, event.startsAt, event.location, event.description]
  );
  // Sprint 3 hook: FR-042 notifications to the org's followers will be created here.
  res.status(201).json({ event: toEvent(await loadEvent(result.insertId), req.user, repOrgIds) });
});

// ---------------------------------------------------------------------
// PUT /api/events/:id   (creator or rep of the event's org)   FR-034, FR-036, FR-037
// ---------------------------------------------------------------------
router.put('/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await loadEvent(id);
  const repOrgIds = await getRepOrgIds(req.user.id);
  if (!canEditEventSync(req.user, existing, repOrgIds)) {
    throw new HttpError(403, 'Only the event’s creator or an organization representative can edit it.');
  }
  if (existing.status === 'cancelled') throw new HttpError(409, 'Cancelled events can’t be edited.');

  const event = validateEventBody(req.body);
  // A changed start time must still be in the future. An unchanged one may be (e.g. fixing a typo
  // in the description while the event is happening).
  const startChanged = event.startsAt.getTime() !== new Date(existing.starts_at).getTime();
  if (startChanged && event.startsAt <= new Date()) {
    throwIfErrors({ startsAt: 'The start time must be in the future.' });
  }

  await pool.query('UPDATE events SET title = ?, category = ?, starts_at = ?, location = ?, description = ? WHERE id = ?', [
    event.title,
    event.category,
    event.startsAt,
    event.location,
    event.description,
    id,
  ]);
  // Sprint 3 hook: FR-043 notify followers if the start time or location changed.
  res.json({ event: toEvent(await loadEvent(id), req.user, repOrgIds) });
});

// ---------------------------------------------------------------------
// POST /api/events/:id/cancel   (creator or rep of the event's org)   FR-035, FR-037
// A SOFT delete: the row stays with status 'cancelled', so it disappears from the upcoming list
// but its detail page can still say "Cancelled" (people who saved the link aren't left confused).
// ---------------------------------------------------------------------
router.post('/:id/cancel', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await loadEvent(id);
  const repOrgIds = await getRepOrgIds(req.user.id);
  if (!canEditEventSync(req.user, existing, repOrgIds)) {
    await audit({ actorId: req.user.id, action: 'event.cancel', objectType: 'event', objectId: id, outcome: 'failure' });
    throw new HttpError(403, 'Only the event’s creator or an organization representative can cancel it.');
  }
  if (existing.status === 'cancelled') throw new HttpError(409, 'This event is already cancelled.');
  await pool.query("UPDATE events SET status = 'cancelled' WHERE id = ?", [id]);
  await audit({ actorId: req.user.id, action: 'event.cancel', objectType: 'event', objectId: id });
  res.json({ event: toEvent(await loadEvent(id), req.user, repOrgIds) });
});

module.exports = router;
