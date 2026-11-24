// Admin: review organization listing requests (FR-016). Approve makes the requester a rep.
// Only admins see the link, and the API rejects everyone else with 403 (SC#4).
import { useEffect, useState } from 'react'
import { api } from '../api.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { formatDateTime } from '../utils/format.js'
import '../styles/pages.css'

export default function Admin() {
  const [requests, setRequests] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [rejecting, setRejecting] = useState(null) // the request waiting for reject confirmation

  const load = () =>
    api.get('/admin/orgs/pending').then((d) => setRequests(d.requests)).catch((err) => setError(err.message))

  useEffect(() => { load() }, [])

  const decide = async (req, decision) => {
    setBusyId(req.id)
    setError('')
    try {
      await api.post(`/admin/orgs/${req.id}/decision`, { decision })
      setNotice(`“${req.name}” was ${decision === 'approve' ? 'approved and added to the directory' : 'rejected'}.`)
      setRequests((list) => list.filter((r) => r.id !== req.id))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="page-header"><h1>Admin: listing requests</h1></div>
      {notice && <div className="alert alert--success" role="status">{notice}</div>}
      {error && <div className="alert alert--error" role="alert">{error}</div>}
      {!requests && !error && <p>Loading…</p>}
      {requests && requests.length === 0 && <p className="empty">No pending requests. 🎉</p>}

      {requests && requests.length > 0 && (
        <ul className="card-list">
          {requests.map((r) => (
            <li key={r.id} className="card">
              <h2>{r.name}</h2>
              <p className="card__meta">
                <span className="badge">{r.category}</span> · Requested {formatDateTime(r.createdAt)}
                {r.requester ? ` by ${r.requester.name} (${r.requester.email})` : ''}
              </p>
              <p className="card__body">{r.description}</p>
              <dl className="detail-list">
                <dt>Contact</dt><dd>{r.contactEmail}</dd>
                <dt>Meetings</dt><dd>{r.meetingInfo || '—'}</dd>
              </dl>
              <div className="card__actions">
                <button type="button" className="btn" disabled={busyId === r.id} onClick={() => decide(r, 'approve').catch((err) => setError(err.message))}>Approve</button>
                <button type="button" className="btn btn--secondary" disabled={busyId === r.id} onClick={() => setRejecting(r)}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(rejecting)}
        title="Reject this request?"
        message={rejecting ? `“${rejecting.name}” will not be added to the directory. The requester will see it as rejected.` : ''}
        confirmLabel="Reject request"
        onConfirm={async () => { await decide(rejecting, 'reject'); setRejecting(null) }}
        onCancel={() => setRejecting(null)}
      />
    </>
  )
}
