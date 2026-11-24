// Single post page (FR-024): text, category, author, date/time, organization.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCategories } from '../hooks/useCategories.js'
import PostCard from '../components/PostCard.jsx'
import '../styles/pages.css'

export default function PostDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const categories = useCategories('posts')
  const [post, setPost] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/posts/${id}`).then((d) => setPost(d.post)).catch((err) => setError(err.message))
  }, [id, user])

  return (
    <>
      <Link className="back-link" to="/feed">← Back to the feed</Link>
      {error && <div className="alert alert--error" role="alert">{error}</div>}
      {!post && !error && <p>Loading…</p>}
      {post && (
        <>
          <h1 className="visually-hidden">Post by {post.author.name}</h1>
          <PostCard post={post} categories={categories} linkToDetail={false} onUpdated={setPost} onDeleted={() => navigate('/feed', { replace: true })} />
        </>
      )}
    </>
  )
}
