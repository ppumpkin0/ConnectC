// Event details. FR-033 view (cancelled events are labeled) · FR-034 edit link · FR-035 cancel (SR#2 confirm)
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { formatDateTime } from '../utils/format.js'
import '../styles/pages.css'

export default function EventDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    api.get(`/events/${id}`).then((d) => setEvent(d.event)).catch((err) => setError(err.message))
  }, [id, user])

  const cancelEvent = async () => {
    const data = await api.post(`/events/${id}/cancel`) // errors are shown inside the dialog
    setEvent(data.event)
    setConfirmOpen(false)
  }

  if (error) return <div className="alert alert--error" role="alert">{error} <Link to="/events">Back to events</Link></div>
  if (!event) return <p>Loading…</p>

  const cancelled = event.status === 'cancelled'

  return (
    <>
      <Link className="back-link" to="/events">← All events</Link>
      <article className="card">
        <div className="page-header">
          <h1>{cancelled && <span className="visually-hidden">Cancelled: </span>}{event.title}</h1>
          {cancelled && <span className="badge badge--cancelled">Cancelled</span>}
        </div>
        {cancelled && <div className="alert alert--error" role="status">This event has been cancelled.</div>}
        <dl className="detail-list">
          <dt>When</dt><dd>{formatDateTime(event.startsAt)} <span className="field__hint">(Eastern Time)</span></dd>
          <dt>Where</dt><dd>{event.location}</dd>
          <dt>Category</dt><dd><span className="badge">{event.category}</span></dd>
          <dt>Organizer</dt>
          <dd>{event.organizer.type === 'org' ? <Link to={`/orgs/${event.organizer.id}`}>{event.organizer.name}</Link> : event.organizer.name}</dd>
          <dt>Status</dt><dd>{cancelled ? 'Cancelled' : 'Scheduled'}</dd>
        </dl>
        <p className="card__body">{event.description}</p>
        {event.canEdit && (
          <div className="toolbar">
            <Link className="btn btn--secondary" to={`/events/${event.id}/edit`}>Edit event</Link>
            <button type="button" className="btn btn--danger" onClick={() => setConfirmOpen(true)}>Cancel event</button>
          </div>
        )}
      </article>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel this event?"
        message={`“${event.title}” on ${formatDateTime(event.startsAt)} will be marked as cancelled and removed from the upcoming events list.`}
        confirmLabel="Cancel event"
        onConfirm={cancelEvent}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
