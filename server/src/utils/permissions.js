// Ownership / permission checks shared by orgs, posts, and events (SC#4, FR-018, FR-025, FR-037).
// The rules live here in one place, so the API and the "show Edit button?" flag never disagree.
const pool = require('../db/pool');

// IDs of every org this user is an authorized representative of.
async function getRepOrgIds(userId) {
  if (!userId) return new Set();
  const [rows] = await pool.query('SELECT org_id FROM org_representatives WHERE user_id = ?', [userId]);
  return new Set(rows.map((r) => r.org_id));
}

async function isOrgRep(userId, orgId) {
  if (!userId || !orgId) return false;
  const [rows] = await pool.query('SELECT 1 FROM org_representatives WHERE user_id = ? AND org_id = ?', [userId, orgId]);
  return rows.length > 0;
}

// FR-017/018/019: an org listing can be changed by its reps or an admin.
async function canManageOrg(user, orgId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return isOrgRep(user.id, orgId);
}

// FR-025/026: a post can be changed by its author or a rep of the org it was posted for.
// Sync version: pass in the user's rep org IDs (so a list of 50 posts doesn't need 50 queries).
function canEditPostSync(user, post, repOrgIds) {
  if (!user) return false;
  return post.author_id === user.id || (post.org_id != null && repOrgIds.has(post.org_id));
}

// FR-034/035/037: an event can be changed by its creator or a rep of its org.
function canEditEventSync(user, event, repOrgIds) {
  if (!user) return false;
  return event.creator_id === user.id || (event.org_id != null && repOrgIds.has(event.org_id));
}

module.exports = { getRepOrgIds, isOrgRep, canManageOrg, canEditPostSync, canEditEventSync };
