// One form for both "Request a listing" (FR-015, /orgs/new) and "Edit listing" (FR-017, /orgs/:id/edit).
// The page knows which mode it's in from whether the URL has an :id.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useCategories } from '../hooks/useCategories.js'
import FormField from '../components/FormField.jsx'
import '../styles/pages.css'

const EMPTY = { name: '', category: '', description: '', contactEmail: '', meetingInfo: '' }

export default function OrgForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const categories = useCategories('orgs')
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const [saving, setSaving] = useState(false)

  // Edit mode: load the current values
  useEffect(() => {
    if (!isEdit) return
    api.get(`/orgs/${id}`)
      .then(({ org, canEdit }) => {
        if (!canEdit) setMessage('You don’t have permission to edit this listing.')
        setForm({ name: org.name, category: org.category, description: org.description, contactEmail: org.contactEmail, meetingInfo: org.meetingInfo || '' })
      })
      .catch((err) => setMessage(err.message))
  }, [id, isEdit])

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setMessage('')
    try {
      if (isEdit) {
        await api.put(`/orgs/${id}`, form)
        navigate(`/orgs/${id}`)
      } else {
        const { org } = await api.post('/orgs', form)
        setSubmitted(org)
      }
    } catch (err) {
      setErrors(err.errors)
      setMessage(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <section className="card prose">
        <h1>Request submitted</h1>
        <div className="alert alert--success" role="status">
          “{submitted.name}” was sent to the Campus Finder admins for review. Once it’s approved it will appear in the directory and you’ll be able to manage it.
        </div>
        <div className="toolbar">
          <Link className="btn" to="/profile">See my requests</Link>
          <Link className="btn btn--secondary" to="/orgs">Back to the directory</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="card">
      <h1>{isEdit ? 'Edit listing' : 'Request an organization listing'}</h1>
      {!isEdit && <p className="page-intro">An admin reviews every request before it appears in the directory.</p>}
      {message && <div className="alert alert--error" role="alert">{message}</div>}
      <form className="form" onSubmit={handleSubmit} noValidate>
        <FormField label="Organization name" value={form.name} onChange={update('name')} error={errors.name} maxLength={120} required />
        <FormField label="Category" as="select" value={form.category} onChange={update('category')} error={errors.category} required>
          <option value="">Choose a category…</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormField>
        <FormField label="Description" as="textarea" value={form.description} onChange={update('description')} error={errors.description} maxLength={2000} hint="What does your organization do? Who should join?" required />
        <FormField label="Contact email" type="email" value={form.contactEmail} onChange={update('contactEmail')} error={errors.contactEmail} required />
        <FormField label="Meeting info" value={form.meetingInfo} onChange={update('meetingInfo')} error={errors.meetingInfo} maxLength={300} hint="Optional, e.g. Tuesdays 6:00 PM, University Union 309" />
        <div className="toolbar">
          <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Submit request'}</button>
          <Link className="btn btn--secondary" to={isEdit ? `/orgs/${id}` : '/orgs'}>Cancel</Link>
        </div>
      </form>
    </section>
  )
}
