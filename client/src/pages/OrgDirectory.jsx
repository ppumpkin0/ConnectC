// Organization directory. FR-012 search · FR-013 category filter · FR-020 alphabetical browse · PR#4 pagination
// The search and filter live in the URL (?q=chess&category=Arts), so results can be bookmarked or shared,
// and the browser Back button works.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCategories } from '../hooks/useCategories.js'
import FormField from '../components/FormField.jsx'
import Pagination from '../components/Pagination.jsx'
import '../styles/pages.css'

export default function OrgDirectory() {
  const { user } = useAuth()
  const categories = useCategories('orgs')
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const category = params.get('category') || ''
  const page = Number(params.get('page')) || 1

  const [search, setSearch] = useState(q) // text box value, applied on submit
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const query = new URLSearchParams({ q, category, page: String(page) })
    api.get(`/orgs?${query}`)
      .then((d) => { setData(d); setError('') })
      .catch((err) => setError(err.message))
  }, [q, category, page])

  // Update URL params (and reset to page 1 when filters change)
  const update = (changes) => {
    const next = { q, category, ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v && v !== '1')))
  }

  return (
    <>
      <div className="page-header">
        <h1>Organizations</h1>
        {user && <Link className="btn" to="/orgs/new">Request a listing</Link>}
      </div>
      <p className="page-intro">Browse Towson clubs and organizations A–Z, or search by name, category, or keyword.</p>

      <form className="filters" role="search" onSubmit={(e) => { e.preventDefault(); update({ q: search.trim(), page: '' }) }}>
        <FormField label="Search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. chess, volunteering" />
        <FormField label="Category" as="select" value={category} onChange={(e) => update({ category: e.target.value, page: '' })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormField>
        <div className="toolbar">
          <button className="btn" type="submit">Search</button>
          {(q || category) && (
            <button className="btn btn--secondary" type="button" onClick={() => { setSearch(''); setParams({}) }}>Clear</button>
          )}
        </div>
      </form>

      {error && <div className="alert alert--error" role="alert">{error}</div>}
      {!data && !error && <p>Loading…</p>}

      {data && (
        <>
          <p className="field__hint" aria-live="polite">{data.total} organization{data.total === 1 ? '' : 's'} found</p>
          {data.orgs.length === 0 ? (
            <p className="empty">No organizations match your search.</p>
          ) : (
            <ul className="card-grid">
              {data.orgs.map((org) => (
                <li key={org.id} className="card">
                  <h2><Link to={`/orgs/${org.id}`}>{org.name}</Link></h2>
                  <p className="card__meta"><span className="badge">{org.category}</span></p>
                  {/* Long descriptions are shortened on the card; the full text is on the detail page */}
                  <p>{org.description.length > 140 ? `${org.description.slice(0, 140)}…` : org.description}</p>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </>
  )
}
