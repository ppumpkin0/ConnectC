// Admin routes. FR-016 review organization listing requests (approve / reject, record the decision,
// make the requester an authorized rep). SR#3 one transaction · SYS#4 audit.
// Every route here requires role = admin (checked on the server, SC#4).
const express = require('express');

const pool = require('../db/pool');
const { HttpError } = require('../middleware/errorHandler');
const { requireAuth, requireRole } = require('../middleware/auth');
const { audit } = require('../utils/audit');
const { parseId } = require('../utils/validate');

const router = express.Router();

// Applies to every route below
router.use(requireAuth, requireRole('admin'));

// ---------------------------------------------------------------------
// GET /api/admin/orgs/pending   (admin)   FR-016
// Oldest first, so requests are handled in the order they arrived.
// ---------------------------------------------------------------------
router.get('/orgs/pending', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.id, o.name, o.category, o.description, o.contact_email, o.meeting_info, o.created_at,
            u.display_name AS requester_name, u.email AS requester_email
       FROM organizations o
       LEFT JOIN users u ON u.id = o.created_by
      WHERE o.status = 'pending'
      ORDER BY o.created_at ASC`
  );
  res.json({
    requests: rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      description: r.description,
      contactEmail: r.contact_email,
      meetingInfo: r.meeting_info,
      createdAt: r.created_at,
      requester: r.requester_name ? { name: r.requester_name, email: r.requester_email } : null,
    })),
  });
});

// ---------------------------------------------------------------------
// POST /api/admin/orgs/:id/decision   (admin)   FR-016
// Body: { decision: 'approve' | 'reject' }
// ---------------------------------------------------------------------
router.post('/orgs/:id/decision', async (req, res) => {
  const id = parseId(req.params.id);
  const decision = req.body?.decision;
  if (decision !== 'approve' && decision !== 'reject') {
    throw new HttpError(400, 'Decision must be "approve" or "reject".', { decision: 'Choose approve or reject.' });
  }
  const newStatus = decision === 'approve' ? 'approved' : 'rejected';

  // SR#3: status change, rep assignment, and audit record commit together or not at all.
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // FOR UPDATE: two admins clicking at the same moment can't both decide the same request.
    const [[org]] = await conn.query('SELECT id, status, created_by FROM organizations WHERE id = ? FOR UPDATE', [id]);
    if (!org) throw new HttpError(404, 'Organization not found.');
    if (org.status !== 'pending') throw new HttpError(409, `This request was already ${org.status}.`);

    // FR-016 "records the decision": who decided and when
    await conn.query('UPDATE organizations SET status = ?, decided_by = ?, decided_at = UTC_TIMESTAMP() WHERE id = ?', [
      newStatus,
      req.user.id,
      id,
    ]);
    // FR-016 "assigns authorized reps": the requester becomes the first rep
    if (decision === 'approve' && org.created_by) {
      await conn.query('INSERT IGNORE INTO org_representatives (user_id, org_id) VALUES (?, ?)', [org.created_by, id]);
    }
    await audit({ actorId: req.user.id, action: `org.${decision}`, objectType: 'organization', objectId: id }, conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  res.json({ id, status: newStatus });
});

module.exports = router;
