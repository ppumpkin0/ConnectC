// Landing / "advertisement" page: explains Campus Finder and invites students to join.
// Also pulls a few live upcoming events from the API, so the page shows the site is dynamic.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime } from '../utils/format.js'
import '../styles/pages.css'
import '../styles/home.css'

const FEATURES = [
  { title: 'Find your people', text: 'Search every club and organization by name, category, or interest.', to: '/orgs', cta: 'Browse organizations' },
  { title: 'Never miss an event', text: 'Upcoming campus events in one calendar, filtered by date and category.', to: '/events', cta: 'See events' },
  { title: 'Know what’s happening', text: 'A community feed of announcements and posts from students and orgs.', to: '/feed', cta: 'Read the feed' },
]

export default function Home() {
  const { user } = useAuth()
  const [events, setEvents] = useState([])

  useEffect(() => {
    api.get('/events').then((d) => setEvents(d.events.slice(0, 3))).catch(() => {})
  }, [])

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <h1 id="hero-title">All of Towson campus life. One place.</h1>
        <p className="hero__lead">
          Stop checking a dozen Instagram accounts, group chats, and flyers. Campus Finder brings Towson’s
          organizations, events, and campus news together.
        </p>
        <div className="toolbar">
          {user ? (
            <Link className="btn btn--gold" to="/feed">Go to your feed</Link>
          ) : (
            <>
              <Link className="btn btn--gold" to="/register">Join with your Towson email</Link>
              <Link className="btn btn--secondary" to="/orgs">Browse without an account</Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="features-title">
        <h2 id="features-title" className="visually-hidden">What you can do</h2>
        <ul className="card-grid">
          {FEATURES.map((f) => (
            <li key={f.title} className="card">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <Link to={f.to}>{f.cta} →</Link>
            </li>
          ))}
        </ul>
      </section>

      {events.length > 0 && (
        <section className="home-events" aria-labelledby="soon-title">
          <h2 id="soon-title">Happening soon</h2>
          <ul className="card-list">
            {events.map((e) => (
              <li key={e.id} className="card">
                <h3><Link to={`/events/${e.id}`}>{e.title}</Link></h3>
                <p className="card__meta">{formatDateTime(e.startsAt)} · {e.location}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
