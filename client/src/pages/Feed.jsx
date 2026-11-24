// Community feed. FR-021 create post · FR-022 newest first · FR-023 filter by category or organization
// FR-027 field errors · PR#4 pagination
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCategories } from '../hooks/useCategories.js'
import FormField from '../components/FormField.jsx'
import PostCard from '../components/PostCard.jsx'
import Pagination from '../components/Pagination.jsx'
import '../styles/pages.css'

export default function Feed() {
  const { user } = useAuth()
  const categories = useCategories('posts')
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const orgId = params.get('orgId') || ''
  const page = Number(params.get('page')) || 1

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [orgs, setOrgs] = useState([]) // for the org filter
  const [myRepOrgs, setMyRepOrgs] = useState([])
  const repOrgs = user ? myRepOrgs : [] // orgs this user can post for (none when logged out)

  // Composer
  const [form, setForm] = useState({ body: '', category: '', orgId: '' })
  const [formErrors, setFormErrors] = useState({})
  const [formStatus, setFormStatus] = useState({ type: '', text: '' })
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    api.get('/orgs').then((d) => setOrgs(d.orgs)).catch(() => {})
  }, [])

  useEffect(() => {
    if (user) api.get('/users/me').then((d) => setMyRepOrgs(d.profile.repOrgs)).catch(() => {})
  }, [user])

  // `user` is a dependency so Edit/Delete buttons refresh after logging in or out
  useEffect(() => {
    const query = new URLSearchParams({ category, orgId, page: String(page) })
    api.get(`/posts?${query}`)
      .then((d) => { setData(d); setError('') })
      .catch((err) => setError(err.message))
  }, [category, orgId, page, user])

  const updateFilters = (changes) => {
    const next = { category, orgId, ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v && v !== '1')))
  }

  const submitPost = async (e) => {
    e.preventDefault()
    setPosting(true)
    setFormErrors({})
    setFormStatus({ type: '', text: '' })
    try {
      const { post } = await api.post('/posts', { ...form, orgId: form.orgId || null })
      setForm({ body: '', category: '', orgId: '' })
      // Show the new post at the top immediately (if it matches the current filters)
      if (page === 1 && (!category || category === post.category) && (!orgId || Number(orgId) === post.org?.id)) {
        setData((d) => ({ ...d, posts: [post, ...d.posts], total: d.total + 1 }))
      }
      setFormStatus({ type: 'success', text: 'Posted!' })
    } catch (err) {
      setFormErrors(err.errors)
      setFormStatus({ type: 'error', text: err.message })
    } finally {
      setPosting(false)
    }
  }

  const replacePost = (updated) => setData((d) => ({ ...d, posts: d.posts.map((p) => (p.id === updated.id ? updated : p)) }))
  const removePost = (id) => setData((d) => ({ ...d, posts: d.posts.filter((p) => p.id !== id), total: d.total - 1 }))

  return (
    <>
      <div className="page-header"><h1>Community feed</h1></div>

      {user ? (
        <section className="card composer" aria-labelledby="composer-heading">
          <h2 id="composer-heading">Share something</h2>
          {formStatus.text && (
            <div className={`alert alert--${formStatus.type}`} role={formStatus.type === 'error' ? 'alert' : 'status'}>{formStatus.text}</div>
          )}
          <form className="form" onSubmit={submitPost} noValidate>
            <FormField label="What’s happening on campus?" as="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} error={formErrors.body} maxLength={2000} />
            <div className="composer__row">
              <FormField label="Category" as="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} error={formErrors.category}>
                <option value="">Choose a category…</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </FormField>
              {repOrgs.length > 0 && (
                <FormField label="Post as" as="select" value={form.orgId} onChange={(e) => setForm({ ...form, orgId: e.target.value })} error={formErrors.orgId}>
                  <option value="">Myself ({user.displayName})</option>
                  {repOrgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </FormField>
              )}
            </div>
            <div><button className="btn" type="submit" disabled={posting}>{posting ? 'Posting…' : 'Post'}</button></div>
          </form>
        </section>
      ) : (
        <p className="alert alert--success"><Link to="/login">Log in</Link> or <Link to="/register">create an account</Link> to post.</p>
      )}

      <form className="filters" aria-label="Filter posts" onSubmit={(e) => e.preventDefault()}>
        <FormField label="Category" as="select" value={category} onChange={(e) => updateFilters({ category: e.target.value, page: '' })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormField>
        <FormField label="Organization" as="select" value={orgId} onChange={(e) => updateFilters({ orgId: e.target.value, page: '' })}>
          <option value="">All organizations</option>
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </FormField>
      </form>

      {error && <div className="alert alert--error" role="alert">{error}</div>}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          {data.posts.length === 0 ? <p className="empty">No posts yet. Be the first!</p> : (
            <ul className="card-list">
              {data.posts.map((p) => (
                <li key={p.id}>
                  <PostCard post={p} categories={categories} onUpdated={replacePost} onDeleted={removePost} />
                </li>
              ))}
            </ul>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => updateFilters({ page: String(p) })} />
        </>
      )}
    </>
  )
}
