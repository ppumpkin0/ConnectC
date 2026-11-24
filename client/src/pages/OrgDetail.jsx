// Organization details. FR-014 view · FR-017 edit link · FR-019 delete (with SR#2 confirmation)
// Also shows the org's upcoming events and recent posts (FR-023 org filter on the API).
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { formatDateTime } from '../utils/format.js'
import '../styles/pages.css'

export default function OrgDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [org, setOrg] = useState(null)
  const [canEdit, setCanEdit] = useState(false)
  const [events, setEvents] = useState([])
  const [posts, setPosts] = useState([])
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    api.get(`/orgs/${id}`)
      .then((d) => { setOrg(d.org); setCanEdit(d.canEdit) })
      .catch((err) => setError(err.message))
    api.get(`/events?orgId=${id}`).then((d) => setEvents(d.events.slice(0, 5))).catch(() => {})
    api.get(`/posts?orgId=${id}`).then((d) => setPosts(d.posts.slice(0, 5))).catch(() => {})
  }, [id])

  const handleDelete = async () => {
    await api.delete(`/orgs/${id}`) // if this throws, ConfirmDialog shows the error
    navigate('/orgs', { replace: true })
  }

  if (error) return <div className="alert alert--error" role="alert">{error} <Link to="/orgs">Back to the directory</Link></div>
  if (!org) return <p>Loading…</p>

  return (
    <>
      <Link className="back-link" to="/orgs">← All organizations</Link>
      <div className="detail detail--split">
        <article className="card">
          <div className="page-header">
            <h1>{org.name}</h1>
            {org.status !== 'approved' && <span className={`badge badge--${org.status}`}>{org.status === 'pending' ? 'Awaiting admin approval' : org.status}</span>}
          </div>
          <p><span className="badge">{org.category}</span></p>
          <p className="card__body">{org.description}</p>
          <dl className="detail-list">
            <dt>Contact</dt>
            <dd><a href={`mailto:${org.contactEmail}`}>{org.contactEmail}</a></dd>
            <dt>Meetings</dt>
            <dd>{org.meetingInfo || 'Contact the organization for meeting details.'}</dd>
          </dl>
          {canEdit && (
            <div className="toolbar">
              <Link className="btn btn--secondary" to={`/orgs/${org.id}/edit`}>Edit listing</Link>
              <button type="button" className="btn btn--danger" onClick={() => setConfirmOpen(true)}>Delete listing</button>
            </div>
          )}
        </article>

        <aside className="detail">
          <section className="card" aria-labelledby="org-events">
            <h2 id="org-events">Upcoming events</h2>
            {events.length === 0 ? <p className="field__hint">No upcoming events.</p> : (
              <ul>
                {events.map((e) => (
                  <li key={e.id}><Link to={`/events/${e.id}`}>{e.title}</Link><br /><span className="card__meta">{formatDateTime(e.startsAt)}</span></li>
                ))}
              </ul>
            )}
          </section>
          <section className="card" aria-labelledby="org-posts">
            <h2 id="org-posts">Recent posts</h2>
            {posts.length === 0 ? <p className="field__hint">No posts yet.</p> : (
              <ul>
                {posts.map((p) => (
                  <li key={p.id}><Link to={`/posts/${p.id}`}>{p.body.length > 60 ? `${p.body.slice(0, 60)}…` : p.body}</Link></li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this listing?"
        message={`“${org.name}” will be removed from the directory, along with its posts and events. This can’t be undone.`}
        confirmLabel="Delete listing"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
