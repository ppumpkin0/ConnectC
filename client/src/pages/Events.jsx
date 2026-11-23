// Campus events. FR-031 upcoming, chronological, not cancelled · FR-032 filter by date range and category
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCategories } from '../hooks/useCategories.js'
import FormField from '../components/FormField.jsx'
import Pagination from '../components/Pagination.jsx'
import { dateTile, formatDateTime, dayStartIso, dayEndIso } from '../utils/format.js'
import '../styles/pages.css'

export default function Events() {
  const { user } = useAuth()
  const categories = useCategories('events')
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const from = params.get('from') || '' // "YYYY-MM-DD" from <input type="date">
  const to = params.get('to') || ''
  const page = Number(params.get('page')) || 1

  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  // Derived during render (no extra state): an impossible date range skips the request
  const rangeError = from && to && from > to ? 'The “From” date must be on or before the “To” date.' : ''

  useEffect(() => {
    if (rangeError) return
    // Convert the chosen local days to exact UTC instants for the API
    const query = new URLSearchParams({ category, from: dayStartIso(from), to: dayEndIso(to), page: String(page) })
    api.get(`/events?${query}`)
      .then((d) => { setData(d); setError('') })
      .catch((err) => setError(err.message))
  }, [category, from, to, page, rangeError])

  const update = (changes) => {
    const next = { category, from, to, ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v && v !== '1')))
  }

  return (
    <>
      <div className="page-header">
        <h1>Upcoming events</h1>
        {user && <Link className="btn" to="/events/new">Create event</Link>}
      </div>

      <form className="filters" aria-label="Filter events" onSubmit={(e) => e.preventDefault()}>
        <FormField label="Category" as="select" value={category} onChange={(e) => update({ category: e.target.value, page: '' })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormField>
        <FormField label="From" type="date" value={from} onChange={(e) => update({ from: e.target.value, page: '' })} />
        <FormField label="To" type="date" value={to} onChange={(e) => update({ to: e.target.value, page: '' })} />
        {(category || from || to) && (
          <div><button type="button" className="btn btn--secondary" onClick={() => setParams({})}>Clear filters</button></div>
        )}
      </form>

      {(rangeError || error) && <div className="alert alert--error" role="alert">{rangeError || error}</div>}
      {!data && !error && !rangeError && <p>Loading…</p>}
      {data && !rangeError && (
        <>
          {data.events.length === 0 ? <p className="empty">No upcoming events match these filters.</p> : (
            <ul className="card-list">
              {data.events.map((ev) => {
                const tile = dateTile(ev.startsAt)
                return (
                  <li key={ev.id} className="card event-card">
                    {/* The tile is decorative; the full date is in the text for screen readers */}
                    <div className="date-tile" aria-hidden="true">
                      <span className="date-tile__month">{tile.month}</span>
                      <span className="date-tile__day">{tile.day}</span>
                    </div>
                    <div>
                      <h2><Link to={`/events/${ev.id}`}>{ev.title}</Link></h2>
                      <p className="card__meta">
                        {formatDateTime(ev.startsAt)} · {ev.location} · <span className="badge">{ev.category}</span>
                      </p>
                      <p className="card__meta">Hosted by {ev.organizer.name}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </>
  )
}
