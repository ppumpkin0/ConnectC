// Writes one row to audit_logs (SYS#4): who did what, to which object, and whether it worked.
// Never pass passwords, hashes, or tokens here (SC#10).
// `db` can be the pool or a transaction connection, so the audit row commits with the change it describes.
const pool = require('../db/pool');

async function audit({ actorId = null, action, objectType = null, objectId = null, outcome = 'success' }, db = pool) {
  try {
    await db.query(
      'INSERT INTO audit_logs (actor_id, action, object_type, object_id, outcome) VALUES (?, ?, ?, ?, ?)',
      [actorId, action, objectType, objectId, outcome]
    );
  } catch (err) {
    // A failed audit write shouldn't break the user's request; just note it server-side.
    console.error(`[audit] could not record ${action}: ${err.message}`);
  }
}

module.exports = { audit };
