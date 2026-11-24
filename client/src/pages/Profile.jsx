// My profile. FR-008 view · FR-009 update (name, major, interests, clubs) · FR-010 delete account (SR#2 confirm)
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import FormField from '../components/FormField.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { formatDate } from '../utils/format.js'
import '../styles/pages.css'

export default function Profile() {
  const { setUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [allOrgs, setAllOrgs] = useState([])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  // Delete account
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    api.get('/users/me').then((d) => setProfile(d.profile)).catch((err) => setMessage({ type: 'error', text: err.message }))
    // Approved orgs for the club picker
    api.get('/orgs').then((d) => setAllOrgs(d.orgs)).catch(() => {})
  }, [])

  const startEditing = () => {
    setForm({
      displayName: profile.displayName,
      major: profile.major || '',
      interests: profile.interests || '',
      clubIds: profile.clubs.map((c) => c.id),
    })
    setErrors({})
    setMessage({ type: '', text: '' })
    setEditing(true)
  }

  const toggleClub = (id) => {
    const has = form.clubIds.includes(id)
    setForm({ ...form, clubIds: has ? form.clubIds.filter((c) => c !== id) : [...form.clubIds, id] })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      const data = await api.put('/users/me', form)
      setProfile(data.profile)
      setUser((u) => ({ ...u, displayName: data.profile.displayName })) // update the header name
      setEditing(false)
      setMessage({ type: 'success', text: 'Profile saved.' })
    } catch (err) {
      setErrors(err.errors)
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  // Step 1: check a password was typed, then open the confirmation dialog (SR#2)
  const askDelete = (e) => {
    e.preventDefault()
    setDeleteError(deletePassword ? '' : 'Enter your password to confirm.')
    if (deletePassword) setConfirmOpen(true)
  }

  // Step 2: the user confirmed in the dialog
  const doDelete = async () => {
    try {
      await api.delete('/users/me', { password: deletePassword })
    } catch (err) {
      setConfirmOpen(false)
      setDeleteError(err.errors?.password || err.message)
      return
    }
    // Full page load to the home page. Two reasons:
    //  1. It clears ALL of the deleted user's data from the app's memory.
    //  2. A React Router navigate('/') here loses a race: React Router runs navigations as
    //     low-priority "transitions", so <ProtectedRoute> would see the user gone and redirect
    //     to /login first.
    window.location.replace('/')
  }

  if (!profile) {
    return message.text ? <div className="alert alert--error" role="alert">{message.text}</div> : <p>Loading…</p>
  }

  return (
    <div className="detail">
      <div className="page-header">
        <h1>My profile</h1>
        {!editing && <button type="button" className="btn" onClick={startEditing}>Edit profile</button>}
      </div>

      {message.text && (
        <div className={`alert alert--${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div>
      )}

      {!editing ? (
        <section className="card" aria-labelledby="about-heading">
          <h2 id="about-heading">{profile.displayName}</h2>
          <dl className="detail-list">
            <dt>Email</dt><dd>{profile.email}</dd>
            <dt>Major</dt><dd>{profile.major || <span className="field__hint">Not set</span>}</dd>
            <dt>Interests</dt><dd>{profile.interests || <span className="field__hint">Not set</span>}</dd>
            <dt>Clubs</dt>
            <dd>
              {profile.clubs.length === 0 ? <span className="field__hint">None yet</span> : (
                profile.clubs.map((c, i) => (
                  <span key={c.id}>{i > 0 && ', '}<Link to={`/orgs/${c.id}`}>{c.name}</Link></span>
                ))
              )}
            </dd>
            <dt>Member since</dt><dd>{formatDate(profile.createdAt)}</dd>
          </dl>
        </section>
      ) : (
        <section className="card" aria-labelledby="edit-heading">
          <h2 id="edit-heading">Edit profile</h2>
          <form className="form" onSubmit={handleSave} noValidate>
            <FormField label="Display name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} error={errors.displayName} maxLength={60} required />
            <FormField label="Major" value={form.major} onChange={(e) => setForm({ ...form, major: e.target.value })} error={errors.major} maxLength={100} />
            <FormField label="Interests" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} error={errors.interests} hint="Separate with commas, e.g. music, hiking, coding" maxLength={500} />
            <fieldset className="checkbox-list">
              <legend>Club affiliations</legend>
              {allOrgs.map((org) => (
                <label key={org.id}>
                  <input type="checkbox" checked={form.clubIds.includes(org.id)} onChange={() => toggleClub(org.id)} />
                  {org.name}
                </label>
              ))}
            </fieldset>
            {errors.clubIds && <span className="field__error">{errors.clubIds}</span>}
            <div className="toolbar">
              <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
              <button className="btn btn--secondary" type="button" onClick={() => setEditing(false)} disabled={saving}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      {profile.repOrgs.length > 0 && (
        <section className="card" aria-labelledby="manage-heading">
          <h2 id="manage-heading">Organizations I manage</h2>
          <ul>
            {profile.repOrgs.map((o) => <li key={o.id}><Link to={`/orgs/${o.id}`}>{o.name}</Link></li>)}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="requests-heading">
        <h2 id="requests-heading">My listing requests</h2>
        {profile.requests.length === 0 ? (
          <p>You haven’t requested any listings. <Link to="/orgs/new">Request one</Link></p>
        ) : (
          <ul>
            {profile.requests.map((r) => (
              <li key={r.id}>
                {r.status === 'rejected' ? r.name : <Link to={`/orgs/${r.id}`}>{r.name}</Link>}{' '}
                <span className={`badge badge--${r.status}`}>{r.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card danger-zone" aria-labelledby="delete-heading">
        <h2 id="delete-heading">Delete account</h2>
        <p>This permanently deletes your profile and your personal posts and signs you out everywhere. It can’t be undone.</p>
        <form className="form" onSubmit={askDelete} noValidate>
          <FormField label="Confirm with your password" type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} error={deleteError} autoComplete="current-password" />
          <div><button className="btn btn--danger" type="submit">Delete my account</button></div>
        </form>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete your account?"
        message={`This permanently deletes the account for ${profile.email}, including your profile and personal posts.`}
        confirmLabel="Yes, delete my account"
        onConfirm={doDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
