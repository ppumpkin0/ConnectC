// One form for creating (FR-030, /events/new) and editing (FR-034, /events/:id/edit) an event.
// FR-036: the server rejects missing fields and past start times; errors appear next to each field.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCategories } from '../hooks/useCategories.js'
import FormField from '../components/FormField.jsx'
import { toDatetimeLocal, fromDatetimeLocal } from '../utils/format.js'
import '../styles/pages.css'

const EMPTY = { title: '', category: '', startsAt: '', location: '', description: '', orgId: '' }

export default function EventForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const categories = useCategories('events')
  const [form, setForm] = useState(EMPTY)
  const [repOrgs, setRepOrgs] = useState([])
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) api.get('/users/me').then((d) => setRepOrgs(d.profile.repOrgs)).catch(() => {})
  }, [user])

  useEffect(() => {
    if (!isEdit) return
    api.get(`/events/${id}`)
      .then(({ event }) => {
        if (!event.canEdit) setMessage('You don’t have permission to edit this event.')
        setForm({
          title: event.title,
          category: event.category,
          startsAt: toDatetimeLocal(event.startsAt), // UTC → local value for the input
          location: event.location,
          description: event.description,
          orgId: '',
        })
      })
      .catch((err) => setMessage(err.message))
  }, [id, isEdit])

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setMessage('')
    // Local input value → UTC ISO string for the API (OR#9)
    const payload = { ...form, startsAt: fromDatetimeLocal(form.startsAt), orgId: form.orgId || null }
    try {
      const data = isEdit ? await api.put(`/events/${id}`, payload) : await api.post('/events', payload)
      navigate(`/events/${data.event.id}`)
    } catch (err) {
      setErrors(err.errors)
      setMessage(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card">
      <h1>{isEdit ? 'Edit event' : 'Create an event'}</h1>
      {message && <div className="alert alert--error" role="alert">{message}</div>}
      <form className="form" onSubmit={handleSubmit} noValidate>
        <FormField label="Title" value={form.title} onChange={update('title')} error={errors.title} maxLength={150} required />
        <FormField label="Category" as="select" value={form.category} onChange={update('category')} error={errors.category} required>
          <option value="">Choose a category…</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormField>
        <FormField label="Starts at" type="datetime-local" value={form.startsAt} onChange={update('startsAt')} error={errors.startsAt} hint="Your local time (Eastern Time for Towson)" required />
        <FormField label="Location" value={form.location} onChange={update('location')} error={errors.location} maxLength={200} required />
        <FormField label="Description" as="textarea" value={form.description} onChange={update('description')} error={errors.description} maxLength={2000} required />
        {!isEdit && repOrgs.length > 0 && (
          <FormField label="Host" as="select" value={form.orgId} onChange={update('orgId')} error={errors.orgId}>
            <option value="">Myself</option>
            {repOrgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </FormField>
        )}
        <div className="toolbar">
          <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}</button>
          <Link className="btn btn--secondary" to={isEdit ? `/events/${id}` : '/events'}>Cancel</Link>
        </div>
      </form>
    </section>
  )
}
