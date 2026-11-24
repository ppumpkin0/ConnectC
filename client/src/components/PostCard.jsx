// One post in the feed or on its detail page. FR-024 details · FR-025 inline edit · FR-026 delete (SR#2)
// Edit/Delete only appear when the API says post.canEdit (author or org rep). The server re-checks anyway.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import FormField from './FormField.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { formatDateTime } from '../utils/format.js'

export default function PostCard({ post, categories, onUpdated, onDeleted, linkToDetail = true }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ body: post.body, category: post.category })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setMessage('')
    try {
      const data = await api.put(`/posts/${post.id}`, form)
      onUpdated?.(data.post)
      setEditing(false)
    } catch (err) {
      setErrors(err.errors)
      setMessage(err.message)
    } finally {
      setSaving(false)
    }
  }

  const edited = new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 1000

  return (
    <article className="card">
      <p className="card__meta">
        <strong>{post.org ? <Link to={`/orgs/${post.org.id}`}>{post.org.name}</Link> : post.author.name}</strong>
        {post.org && <> · posted by {post.author.name}</>}
        {' · '}
        {linkToDetail ? <Link to={`/posts/${post.id}`}>{formatDateTime(post.createdAt)}</Link> : formatDateTime(post.createdAt)}
        {edited && ' · edited'}
        {' '}<span className="badge">{post.category}</span>
      </p>

      {!editing ? (
        <p className="card__body">{post.body}</p>
      ) : (
        <form className="form form--wide" onSubmit={save} noValidate>
          {message && <div className="alert alert--error" role="alert">{message}</div>}
          <FormField label="Post text" as="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} error={errors.body} maxLength={2000} />
          <FormField label="Category" as="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} error={errors.category}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </FormField>
          <div className="toolbar">
            <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            <button className="btn btn--secondary" type="button" onClick={() => { setEditing(false); setForm({ body: post.body, category: post.category }) }}>Cancel</button>
          </div>
        </form>
      )}

      {post.canEdit && !editing && (
        <div className="card__actions">
          <button type="button" className="btn btn--secondary" onClick={() => setEditing(true)}>Edit</button>
          <button type="button" className="btn btn--danger" onClick={() => setConfirmOpen(true)}>Delete</button>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        message={`“${post.body.length > 80 ? `${post.body.slice(0, 80)}…` : post.body}” will be removed from the feed. This can’t be undone.`}
        confirmLabel="Delete post"
        onConfirm={async () => { await api.delete(`/posts/${post.id}`); setConfirmOpen(false); onDeleted?.(post.id) }}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  )
}
